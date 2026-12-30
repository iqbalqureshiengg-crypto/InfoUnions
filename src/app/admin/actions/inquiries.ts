"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AuthorizationError, requireAdminAction } from "@/lib/auth";
import { tellBuyerDetailsShared } from "@/lib/admin/sharing";
import { createSessionClient } from "@/lib/supabase/server";
import { describeEmailResult, isEmailConfigured, sendEmail } from "@/lib/email/send";
import { vendorInquiryForward } from "@/lib/email/templates";
import { callRewards, isProgrammeOn } from "@/lib/rewards/server";
import { getVendorPlan, maskContact } from "@/lib/vendor-plan";
import { companyHint } from "@/lib/rewards/config";
import { INQUIRY_STATUSES, inquiryStatusLabel } from "@/lib/constants";
import type { FormState } from "@/lib/types";

const statusSchema = z.enum(INQUIRY_STATUSES.map((s) => s.value) as [string, ...string[]]);
const uuid = z.uuid();

async function guard(): Promise<{ admin: Awaited<ReturnType<typeof requireAdminAction>> } | FormState> {
  try {
    return { admin: await requireAdminAction("inquiries") };
  } catch (e) {
    if (e instanceof AuthorizationError) return { status: "error", message: e.message };
    throw e;
  }
}

export async function updateInquiryStatus(inquiryId: string, _: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("status" in g) return g;
  const status = statusSchema.safeParse(formData.get("status"));
  if (!uuid.safeParse(inquiryId).success || !status.success) return { status: "error", message: "Invalid status." };
  if (status.data === "forwarded") {
    return { status: "error", message: "Use “Forward Inquiry to Vendor” to forward an inquiry, so the vendor is actually emailed." };
  }
  const db = await createSessionClient();
  const { data: current } = await db.from("vendor_inquiries").select("status").eq("id", inquiryId).single();
  if (!current) return { status: "error", message: "Inquiry not found." };
  if (current.status === status.data) return { status: "success", message: "Status unchanged." };
  const { error } = await db.from("vendor_inquiries").update({ status: status.data }).eq("id", inquiryId);
  if (error) return { status: "error", message: error.message };
  await db.from("inquiry_events").insert({
    inquiry_id: inquiryId,
    actor_id: g.admin.id,
    actor_name: g.admin.fullName || g.admin.email,
    event_type: "status_changed",
    details: { from: current.status, to: status.data },
  });
  revalidatePath(`/admin/inquiries/${inquiryId}`);
  revalidatePath("/admin/inquiries");
  return { status: "success", message: `Status updated to “${inquiryStatusLabel(status.data)}”.` };
}

export async function assignInquiry(inquiryId: string, _: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("status" in g) return g;
  const raw = String(formData.get("assignedTo") ?? "");
  const assignedTo = raw ? uuid.safeParse(raw) : null;
  if (assignedTo && !assignedTo.success) return { status: "error", message: "Invalid team member." };
  const db = await createSessionClient();
  let assigneeName: string | null = null;
  if (assignedTo?.success) {
    const { data: member } = await db.from("admin_users").select("full_name, email, is_active").eq("id", assignedTo.data).maybeSingle();
    if (!member?.is_active) return { status: "error", message: "That team member is not active." };
    assigneeName = member.full_name || member.email;
  }
  const { error } = await db.from("vendor_inquiries").update({ assigned_to: assignedTo?.success ? assignedTo.data : null }).eq("id", inquiryId);
  if (error) return { status: "error", message: error.message };
  await db.from("inquiry_events").insert({
    inquiry_id: inquiryId,
    actor_id: g.admin.id,
    actor_name: g.admin.fullName || g.admin.email,
    event_type: "assigned",
    details: { to: assigneeName ?? "Unassigned" },
  });
  revalidatePath(`/admin/inquiries/${inquiryId}`);
  return { status: "success", message: assigneeName ? `Assigned to ${assigneeName}.` : "Inquiry unassigned." };
}

export async function addInquiryNote(inquiryId: string, _: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("status" in g) return g;
  const body = z.string().trim().min(1, "Write a note first.").max(4000).safeParse(formData.get("body"));
  if (!body.success) return { status: "error", fieldErrors: { body: body.error.issues[0].message } };
  const db = await createSessionClient();
  const authorName = g.admin.fullName || g.admin.email;
  const { error } = await db.from("inquiry_notes").insert({ inquiry_id: inquiryId, author_id: g.admin.id, author_name: authorName, body: body.data });
  if (error) return { status: "error", message: error.message };
  await db.from("inquiry_events").insert({ inquiry_id: inquiryId, actor_id: g.admin.id, actor_name: authorName, event_type: "note_added", details: {} });
  revalidatePath(`/admin/inquiries/${inquiryId}`);
  return { status: "success", message: "Note added." };
}

/**
 * Forward Inquiry to Vendor.
 * Emails the buyer's requirement and contact details to the vendor's registered
 * business email. The status changes to "Forwarded to Vendor" ONLY if the email
 * was actually accepted by the email service.
 */
export async function forwardInquiry(inquiryId: string, _: FormState, formData: FormData): Promise<FormState> {
  const g = await guard();
  if ("status" in g) return g;
  if (!uuid.safeParse(inquiryId).success) return { status: "error", message: "Invalid inquiry." };
  if (!isEmailConfigured()) {
    return { status: "error", message: "Email service is not configured (RESEND_API_KEY / EMAIL_FROM), so the inquiry was NOT forwarded. See docs/SETUP.md." };
  }
  const note = z.string().trim().max(1500).safeParse(formData.get("note") ?? "");
  const db = await createSessionClient();
  const { data: inq } = await db.from("vendor_inquiries").select("*, category:vendor_categories(name)").eq("id", inquiryId).single();
  if (!inq) return { status: "error", message: "Inquiry not found." };
  if (!inq.vendor_id) return { status: "error", message: "This inquiry is no longer linked to a vendor." };
  if (inq.status === "rejected" || inq.status === "closed") {
    return { status: "error", message: "Re-open the inquiry (change its status) before forwarding it." };
  }
  const { data: priv } = await db.from("vendor_private").select("business_email").eq("vendor_id", inq.vendor_id).maybeSingle();
  const to = priv?.business_email;
  if (!to) return { status: "error", message: "This vendor has no registered business email. Add one on the vendor's admin page first." };

  const actorName = g.admin.fullName || g.admin.email;
  // Providers on the Free plan get the solution needed, and the industry and size when a member asked.
  const { premium } = await getVendorPlan(inq.vendor_id);
  const shared = premium || Boolean(inq.contact_shared_at);
  const { data: sender } = shared ? { data: null } : await db.from("enquiry_rewards").select("member:members(industry, company_size)").eq("inquiry_id", inquiryId).maybeSingle();
  const result = await sendEmail({
    to,
    ...(shared && { replyTo: inq.buyer_email }),
    ...vendorInquiryForward({
      reference: inq.reference,
      vendorName: inq.vendor_name_snapshot,
      contact: shared ? { name: inq.buyer_name, designation: inq.buyer_designation, company: inq.buyer_company, email: inq.buyer_email, phone: inq.buyer_phone, requirement: inq.requirement } : null,
      hint: companyHint(sender?.member),
      solutionRequired: shared ? inq.solution_required : maskContact(inq.solution_required, [inq.buyer_name, inq.buyer_designation, inq.buyer_company]),
      budget: inq.budget,
      timeline: inq.timeline,
      categoryName: (inq.category as { name: string } | null)?.name ?? null,
      createdAt: inq.created_at,
      note: note.success && note.data ? note.data : null,
    }),
  });

  if (!result.ok) {
    await db.from("inquiry_events").insert({
      inquiry_id: inquiryId,
      actor_id: g.admin.id,
      actor_name: actorName,
      event_type: "forward_failed",
      details: { to, result: describeEmailResult(result) },
    });
    revalidatePath(`/admin/inquiries/${inquiryId}`);
    return { status: "error", message: `The email to the vendor ${describeEmailResult(result)}. The inquiry was NOT forwarded.` };
  }

  const now = new Date().toISOString();
  await db
    .from("vendor_inquiries")
    .update({ status: "forwarded", forwarded_at: now, forwarded_by: g.admin.id, forwarded_to_email: to, ...(shared && !inq.contact_shared_at && { contact_shared_at: now }) })
    .eq("id", inquiryId);
  await db.from("inquiry_events").insert({
    inquiry_id: inquiryId,
    actor_id: g.admin.id,
    actor_name: actorName,
    event_type: "forwarded",
    details: { to, from_status: inq.status, email_id: result.id, note: note.success ? note.data || null : null },
  });
  // If a rewards member sent this, the vendor can now confirm it in the vendor portal.
  if (await isProgrammeOn()) await callRewards("rewards_release_enquiry", { p_inquiry: inquiryId, p_actor: g.admin.id });
  const told = shared ? await tellBuyerDetailsShared(inquiryId) : " This vendor is on the Free plan, so the buyer's details and full requirement were left out.";
  revalidatePath(`/admin/inquiries/${inquiryId}`);
  revalidatePath("/admin/inquiries");
  return { status: "success", message: `Inquiry forwarded to ${inq.vendor_name_snapshot} (${to}). Status set to “Forwarded to Vendor”.${told}` };
}
