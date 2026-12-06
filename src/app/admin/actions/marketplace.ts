"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { adminAction, bool, dbError, isUuid, optStr, parseLines, revalidatePublic, str, uploadImage } from "@/lib/admin/helpers";
import { url as urlSchema } from "@/lib/validation";
import { siteUrl } from "@/lib/env";
import { sendEmail } from "@/lib/email/send";
import { vendorApproved } from "@/lib/email/templates";
import { slugify } from "@/lib/utils";
import type { FormState } from "@/lib/types";

type Db = Parameters<Parameters<typeof adminAction>[1]>[0]["db"];

const VENDOR_STATUSES = ["pending", "approved", "rejected", "suspended"];

async function setCategories(db: Db, vendorId: string, categoryIds: string[]) {
  await db.from("vendor_category_links").delete().eq("vendor_id", vendorId);
  const ids = [...new Set(categoryIds.filter(isUuid))];
  if (ids.length) await db.from("vendor_category_links").insert(ids.map((category_id) => ({ vendor_id: vendorId, category_id })));
}

/** Solutions are edited as lines: "Name | Description | category-slug (optional)". */
async function setSolutions(db: Db, vendorId: string, text: string) {
  const { data: cats } = await db.from("vendor_categories").select("id, slug, name");
  const findCat = (v?: string) => (v ? cats?.find((c) => c.slug === v.toLowerCase() || c.name.toLowerCase() === v.toLowerCase())?.id ?? null : null);
  await db.from("vendor_solutions").delete().eq("vendor_id", vendorId);
  const rows = parseLines(text).slice(0, 50).map(([name, description, cat], i) => ({
    vendor_id: vendorId,
    name: name.slice(0, 200),
    description: description?.slice(0, 1000) || null,
    category_id: findCat(cat),
    sort_order: i,
  }));
  if (rows.length) await db.from("vendor_solutions").insert(rows);
}

export async function saveVendor(vendorId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("marketplace", async ({ db }) => {
    const name = str(fd, "name");
    const errors: Record<string, string> = {};
    if (name.length < 2) errors.name = "Enter the company name.";
    const slug = slugify(str(fd, "slug") || name);
    const status = str(fd, "status");
    if (!VENDOR_STATUSES.includes(status)) errors.status = "Choose a status.";
    let website: string | null = null;
    if (str(fd, "website")) {
      const w = urlSchema.safeParse(str(fd, "website"));
      if (!w.success) errors.website = "Enter a valid website address.";
      else website = w.data;
    }
    const businessEmail = optStr(fd, "businessEmail");
    if (businessEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)) errors.businessEmail = "Enter a valid email.";
    if (Object.keys(errors).length) return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: errors };

    let logo: string | null | undefined;
    try {
      logo = await uploadImage(db, fd.get("logo"), "vendors");
    } catch (e) {
      return { status: "error", fieldErrors: { logo: (e as Error).message } };
    }
    if (bool(fd, "removeLogo")) logo = null;

    const { data: existing } = vendorId ? await db.from("vendors").select("approved_at").eq("id", vendorId).single() : { data: null };
    const row = {
      name,
      slug,
      short_description: optStr(fd, "shortDescription"),
      about: optStr(fd, "about"),
      overview: optStr(fd, "overview"),
      website,
      headquarters: optStr(fd, "headquarters"),
      city: optStr(fd, "city"),
      country: optStr(fd, "country"),
      public_email: optStr(fd, "publicEmail"),
      public_phone: optStr(fd, "publicPhone"),
      status,
      approved_at: status === "approved" ? existing?.approved_at ?? new Date().toISOString() : existing?.approved_at ?? null,
      ...(logo !== undefined ? { logo_url: logo } : {}),
    };
    const res = vendorId
      ? await db.from("vendors").update(row).eq("id", vendorId).select("id").single()
      : await db.from("vendors").insert(row).select("id").single();
    if (res.error) return dbError(res.error.message);
    const id = res.data.id;
    await db.from("vendor_private").upsert({
      vendor_id: id,
      business_email: businessEmail,
      contact_person: optStr(fd, "contactPerson"),
      contact_designation: optStr(fd, "contactDesignation"),
      contact_phone: optStr(fd, "contactPhone"),
      internal_notes: optStr(fd, "internalNotes"),
    });
    await setCategories(db, id, fd.getAll("categoryIds").map(String));
    await setSolutions(db, id, str(fd, "solutions"));
    revalidatePublic();
    if (!vendorId) redirect(`/admin/marketplace/vendors/${id}?saved=1`);
    return { status: "success", message: "Vendor saved." };
  });
}

export async function deleteVendor(vendorId: string) {
  await adminAction("marketplace", async ({ db }) => {
    await db.from("vendors").delete().eq("id", vendorId);
    revalidatePublic();
    return { status: "success" };
  });
  redirect("/admin/marketplace/vendors?deleted=1");
}

/** Approve a "List Your Company" application: creates a live vendor profile. */
export async function approveSubmission(submissionId: string, _: FormState, fd: FormData): Promise<FormState> {
  let vendorId: string | null = null;
  const result = await adminAction("marketplace", async ({ admin, db }) => {
    const { data: s } = await db.from("vendor_submissions").select("*").eq("id", submissionId).single();
    if (!s) return { status: "error", message: "Application not found." };
    if (s.status !== "pending") return { status: "error", message: "This application has already been reviewed." };

    let logoUrl: string | null = null;
    if (s.logo_path) {
      const { data: blob } = await db.storage.from("submissions").download(s.logo_path);
      if (blob) {
        const ext = s.logo_path.split(".").pop();
        const path = `vendors/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
        const up = await db.storage.from("media").upload(path, blob, { contentType: blob.type || `image/${ext === "jpg" ? "jpeg" : ext}` });
        if (!up.error) logoUrl = db.storage.from("media").getPublicUrl(path).data.publicUrl;
      }
    }

    let slug = slugify(s.company_name);
    const { data: clash } = await db.from("vendors").select("id").eq("slug", slug).maybeSingle();
    if (clash) slug = `${slug}-${randomUUID().slice(0, 4)}`;
    const city = s.headquarters.split(",")[0]?.trim() || null;

    const { data: vendor, error } = await db
      .from("vendors")
      .insert({
        name: s.company_name,
        slug,
        logo_url: logoUrl,
        short_description: s.description.length > 220 ? `${s.description.slice(0, 217)}…` : s.description,
        about: s.description,
        website: s.website,
        headquarters: s.headquarters,
        city,
        status: "approved",
        approved_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error || !vendor) return dbError(error?.message ?? "Could not create vendor.");
    vendorId = vendor.id;
    await db.from("vendor_private").insert({
      vendor_id: vendor.id,
      business_email: s.business_email,
      contact_person: s.contact_person,
      contact_designation: s.designation,
      contact_phone: s.phone,
    });
    await setCategories(db, vendor.id, s.category_ids ?? []);
    await setSolutions(db, vendor.id, s.solutions_offered);
    await db
      .from("vendor_submissions")
      .update({ status: "approved", reviewed_by: admin.id, reviewed_at: new Date().toISOString(), vendor_id: vendor.id, review_notes: optStr(fd, "notes") })
      .eq("id", submissionId);

    if (bool(fd, "notify")) {
      await sendEmail({
        to: s.business_email,
        ...vendorApproved({ companyName: s.company_name, contactPerson: s.contact_person, profileUrl: `${siteUrl}/marketplace/vendors/${slug}` }),
      });
    }
    revalidatePublic();
    return { status: "success" };
  });
  if (result.status === "success" && vendorId) redirect(`/admin/marketplace/vendors/${vendorId}?approved=1`);
  return result;
}

export async function rejectSubmission(submissionId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("marketplace", async ({ admin, db }) => {
    const { error } = await db
      .from("vendor_submissions")
      .update({ status: "rejected", reviewed_by: admin.id, reviewed_at: new Date().toISOString(), review_notes: optStr(fd, "notes") })
      .eq("id", submissionId)
      .eq("status", "pending");
    if (error) return { status: "error", message: error.message };
    return { status: "success", message: "Application rejected. Nothing was published." };
  });
}

export async function saveVendorCategory(categoryId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("marketplace", async ({ db }) => {
    const name = str(fd, "name");
    if (name.length < 2) return { status: "error", fieldErrors: { name: "Enter a name." } };
    const groups = str(fd, "groups").split(",").map((g) => g.trim()).filter(Boolean);
    const row = { name, groups, is_active: categoryId ? bool(fd, "isActive") : true, description: optStr(fd, "description") };
    const res = categoryId
      ? await db.from("vendor_categories").update(row).eq("id", categoryId)
      : await db.from("vendor_categories").insert({ ...row, slug: slugify(name), sort_order: 100 });
    if (res.error) return dbError(res.error.message.includes("duplicate") ? "A category with this name already exists." : res.error.message);
    revalidatePublic();
    return { status: "success", message: categoryId ? "Category updated." : `Category “${name}” added.` };
  });
}

export async function deleteVendorCategory(categoryId: string) {
  await adminAction("marketplace", async ({ db }) => {
    await db.from("vendor_categories").delete().eq("id", categoryId);
    revalidatePublic();
    return { status: "success" };
  });
  redirect("/admin/marketplace/categories");
}
