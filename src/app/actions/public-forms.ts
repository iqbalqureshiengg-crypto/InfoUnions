"use server";

/**
 * Server Actions for every public form. Each one:
 *   1. rejects spam (honeypot + timing) and rate-limits the visitor,
 *   2. validates and cleans the input on the server,
 *   3. saves it with the server-only service-role client,
 *   4. sends emails only if the email service is configured, and reports honestly.
 */
import { randomUUID } from "node:crypto";
import { CONSENT } from "@/lib/consent";
import { recordConsent } from "@/lib/consent-server";
import { getCurrentMember } from "@/lib/member-auth";
import { callRewards, isProgrammeOn } from "@/lib/rewards/server";
import { siteUrl } from "@/lib/env";
import { looksLikeSpam, rateLimit } from "@/lib/security";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import {
  communityApplicationSchema,
  contactSchema,
  eventRegistrationSchema,
  fieldErrors,
  formToObject,
  inquirySchema,
  jobApplicationSchema,
  isWorkEmail,
  newsletterSchema,
  vendorApplicationSchema,
} from "@/lib/validation";
import { adminRecipients, sendEmail } from "@/lib/email/send";
import {
  accountNotice,
  adminGenericAlert,
  adminNewInquiry,
  adminNewVendorSubmission,
  buyerInquiryConfirmation,
  eventRegistrationConfirmation,
  vendorSubmissionConfirmation,
} from "@/lib/email/templates";
import { BRAND, eventFormatLabel, JOB_AREAS } from "@/lib/constants";
import type { FormState } from "@/lib/types";

const NOT_CONNECTED: FormState = {
  status: "error",
  message:
    "This form isn't connected to the database yet, so nothing was saved. (Website owner: add the Supabase keys described in docs/SETUP.md.)",
};
const SPAM: FormState = { status: "error", message: "We couldn't submit this form. Please wait a moment and try again." };
const RATE_LIMITED: FormState = {
  status: "error",
  message: "You've submitted this form several times in a short period. Please try again later.",
};
const VALIDATION: FormState = { status: "error", message: "Please correct the highlighted fields." };
const SERVER_ERROR: FormState = { status: "error", message: "Something went wrong on our side. Please try again in a few minutes." };

async function guard(formData: FormData, action: string, max: number, windowSeconds: number): Promise<FormState | null> {
  if (!isServiceRoleConfigured()) return NOT_CONNECTED;
  if (looksLikeSpam(formData)) return SPAM;
  if (!(await rateLimit(action, max, windowSeconds))) return RATE_LIMITED;
  return null;
}

const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

// ---------------------------------------------------------------------------
// Vendor business inquiry (core lead-generation workflow)
// ---------------------------------------------------------------------------
export async function submitInquiry(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "inquiry", 5, 60 * 60);
  if (blocked) return blocked;

  const parsed = inquirySchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;
  if (!isWorkEmail(input.email)) {
    // Members the team approved by hand have no official address to give.
    const member = await getCurrentMember();
    if (!(member?.approved_at && member.status === "active" && member.email === input.email)) {
      return { ...VALIDATION, fieldErrors: { email: "Please use your official work email (not a personal address)." } };
    }
  }
  if (!isUuid(input.vendorId)) return { status: "error", message: "This vendor can't receive inquiries yet." };

  const db = createServiceClient();

  // The vendor must exist and be approved.
  const { data: vendor } = await db
    .from("vendors")
    .select("id, name, status, vendor_category_links(category:vendor_categories(id, name, slug)), vendor_solutions(name, category_id)")
    .eq("id", input.vendorId)
    .maybeSingle();
  if (!vendor || vendor.status !== "approved") {
    return { status: "error", message: "This vendor is not currently accepting inquiries." };
  }

  // Link the inquiry to a marketplace category where we can work it out.
  const categories = (vendor.vendor_category_links ?? [])
    .map((l) => l.category)
    .filter((c): c is { id: string; name: string; slug: string } => Boolean(c));
  const needle = input.solutionRequired.toLowerCase();
  const category =
    categories.find((c) => input.categorySlug && c.slug === input.categorySlug) ??
    categories.find((c) => needle.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(needle)) ??
    (() => {
      const sol = (vendor.vendor_solutions ?? []).find((s) => s.name.toLowerCase() === needle || needle.includes(s.name.toLowerCase()));
      return sol?.category_id ? categories.find((c) => c.id === sol.category_id) : undefined;
    })() ??
    (categories.length === 1 ? categories[0] : undefined);

  const { data: inquiry, error } = await db
    .from("vendor_inquiries")
    .insert({
      vendor_id: vendor.id,
      vendor_name_snapshot: vendor.name,
      category_id: category?.id ?? null,
      buyer_name: input.fullName,
      buyer_email: input.email,
      buyer_phone: input.phone,
      buyer_company: input.company,
      buyer_designation: input.designation,
      solution_required: input.solutionRequired,
      requirement: input.requirement,
      budget: input.budget,
      timeline: input.timeline,
      consent_given: true,
    })
    .select("id, reference, created_at")
    .single();
  if (error || !inquiry) {
    console.error("[inquiry] insert failed", error?.message);
    return SERVER_ERROR;
  }

  await recordConsent({ purpose: "enquiry", email: input.email, notice: CONSENT.enquiry(vendor.name), source: "enquiry_form", reference: inquiry.reference });

  const emailData = {
    reference: inquiry.reference,
    vendorName: vendor.name,
    buyerName: input.fullName,
    buyerEmail: input.email,
    buyerPhone: input.phone,
    buyerCompany: input.company,
    buyerDesignation: input.designation,
    solutionRequired: input.solutionRequired,
    requirement: input.requirement,
    budget: input.budget,
    timeline: input.timeline,
    categoryName: category?.name ?? null,
    createdAt: inquiry.created_at,
  };

  const [buyerResult, adminResult] = await Promise.all([
    sendEmail({ to: input.email, ...buyerInquiryConfirmation(emailData) }),
    sendEmail({
      to: adminRecipients(),
      replyTo: input.email,
      ...adminNewInquiry({ ...emailData, adminUrl: `${siteUrl}/admin/inquiries/${inquiry.id}` }),
    }),
  ]);

  await db.from("vendor_inquiries").update({ buyer_confirmation_sent: buyerResult.ok, admin_notification_sent: adminResult.ok }).eq("id", inquiry.id);
  await db.from("inquiry_events").insert([
    { inquiry_id: inquiry.id, event_type: "created", actor_name: "Website", details: { category: category?.name ?? null } },
    {
      inquiry_id: inquiry.id,
      event_type: buyerResult.ok ? "email_sent" : "email_failed",
      actor_name: "System",
      details: { email: "buyer_confirmation", result: buyerResult.ok ? "sent" : buyerResult.reason },
    },
    {
      inquiry_id: inquiry.id,
      event_type: adminResult.ok ? "email_sent" : "email_failed",
      actor_name: "System",
      details: { email: "admin_notification", result: adminResult.ok ? "sent" : adminResult.reason },
    },
  ]);

  return {
    status: "success",
    message: "Inquiry submitted.",
    data: { reference: inquiry.reference, emailSent: buyerResult.ok, vendorName: vendor.name, reward: await linkToMember(inquiry.id) },
  };
}

/** Adds the enquiry to the signed-in member's rewards. The enquiry itself is already saved, so problems here never affect it. */
async function linkToMember(inquiryId: string): Promise<string | null> {
  try {
    if (!(await isProgrammeOn())) return null;
    const member = await getCurrentMember();
    if (!member) return null;
    const res = await callRewards("rewards_register_enquiry", { p_inquiry: inquiryId, p_member: member.id });
    if (!res.ok) return null;
    const { eligible, reason } = res.data as { eligible: boolean; reason: string | null };
    return eligible ? "eligible" : reason;
  } catch (e) {
    console.error("[rewards] enquiry not linked", e);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Event registration
// ---------------------------------------------------------------------------
export async function registerForEvent(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "event-registration", 8, 60 * 60);
  if (blocked) return blocked;

  const parsed = eventRegistrationSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;
  if (!isUuid(input.eventId)) return { ...VALIDATION, fieldErrors: { eventId: "Please choose an event." } };

  const db = createServiceClient();
  const { data: event } = await db
    .from("events")
    .select("id, title, slug, status, registration_open, starts_at, ends_at, timezone, venue, city, format")
    .eq("id", input.eventId)
    .maybeSingle();
  const ended = event ? new Date(event.ends_at ?? event.starts_at).getTime() < Date.now() : true;
  if (!event || event.status !== "published" || !event.registration_open || ended) {
    return { ...VALIDATION, fieldErrors: { eventId: "Registration for this event is closed." } };
  }

  const { error } = await db.from("event_registrations").insert({
    event_id: event.id,
    full_name: input.fullName,
    email: input.email,
    phone: input.phone,
    company: input.company,
    designation: input.designation,
  });
  if (error) {
    if (error.code === "23505") {
      return { status: "success", message: "You're already registered for this event with this email address.", data: { already: true, eventTitle: event.title } };
    }
    console.error("[registration] insert failed", error.message);
    return SERVER_ERROR;
  }

  await recordConsent({ purpose: "event", email: input.email, notice: CONSENT.event, source: "event_form", reference: event.slug });

  const confirmation = await sendEmail({
    to: input.email,
    ...eventRegistrationConfirmation({
      fullName: input.fullName,
      eventTitle: event.title,
      startsAt: event.starts_at,
      timezone: event.timezone,
      venue: event.venue,
      city: event.city,
      format: eventFormatLabel(event.format),
      eventUrl: `${siteUrl}/events/${event.slug}`,
    }),
  });
  if (confirmation.ok) {
    await db.from("event_registrations").update({ confirmation_email_sent: true }).eq("event_id", event.id).eq("email", input.email);
  }
  await sendEmail({
    to: adminRecipients(),
    ...adminGenericAlert({
      title: `New registration: ${event.title}`,
      intro: "A new event registration was received.",
      rows: [["Name", input.fullName], ["Designation", input.designation], ["Company", input.company], ["Event", event.title]],
      adminUrl: `${siteUrl}/admin/events/${event.id}/registrations`,
    }),
  });

  return { status: "success", message: "Registration received.", data: { emailSent: confirmation.ok, eventTitle: event.title } };
}

// ---------------------------------------------------------------------------
// "List Your Company" vendor application (never auto-published)
// ---------------------------------------------------------------------------
const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export async function submitVendorApplication(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "vendor-application", 3, 60 * 60 * 24);
  if (blocked) return blocked;

  const parsed = vendorApplicationSchema.safeParse(formToObject(formData, ["categoryIds"]));
  if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;

  // Optional logo upload: PNG/JPG/WebP only (no SVG, which can contain scripts), max 2 MB.
  const logo = formData.get("logo");
  let logoPath: string | null = null;
  const db = createServiceClient();
  if (logo instanceof File && logo.size > 0) {
    const ext = LOGO_TYPES[logo.type];
    if (!ext) return { ...VALIDATION, fieldErrors: { logo: "Logo must be a PNG, JPG or WebP image." } };
    if (logo.size > 2 * 1024 * 1024) return { ...VALIDATION, fieldErrors: { logo: "Logo must be 2 MB or smaller." } };
    const bytes = new Uint8Array(await logo.arrayBuffer());
    if (!matchesImageSignature(bytes, ext)) return { ...VALIDATION, fieldErrors: { logo: "This file doesn't look like a valid image." } };
    logoPath = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
    const { error: upErr } = await db.storage.from("submissions").upload(logoPath, bytes, { contentType: logo.type, upsert: false });
    if (upErr) {
      console.error("[vendor-application] logo upload failed", upErr.message);
      return { ...VALIDATION, fieldErrors: { logo: "We couldn't upload this logo. Please try a different file." } };
    }
  }

  // Only keep category ids that really exist.
  const validIds = input.categoryIds.filter(isUuid);
  const { data: cats } = await db.from("vendor_categories").select("id").in("id", validIds.length ? validIds : ["00000000-0000-0000-0000-000000000000"]);
  const categoryIds = (cats ?? []).map((c) => c.id);
  if (categoryIds.length === 0) return { ...VALIDATION, fieldErrors: { categoryIds: "Select at least one technology category." } };

  const { data: submission, error } = await db
    .from("vendor_submissions")
    .insert({
      company_name: input.companyName,
      website: input.website,
      business_email: input.businessEmail,
      contact_person: input.contactPerson,
      designation: input.designation,
      phone: input.phone,
      description: input.description,
      category_ids: categoryIds,
      solutions_offered: input.solutionsOffered,
      headquarters: input.headquarters,
      logo_path: logoPath,
    })
    .select("id")
    .single();
  if (error || !submission) {
    console.error("[vendor-application] insert failed", error?.message);
    return SERVER_ERROR;
  }

  await recordConsent({ purpose: "vendor_listing", email: input.businessEmail, notice: CONSENT.vendorListing, source: "vendor_application_form", reference: submission.id });

  const confirmation = await sendEmail({
    to: input.businessEmail,
    ...vendorSubmissionConfirmation({ companyName: input.companyName, contactPerson: input.contactPerson }),
  });
  if (confirmation.ok) await db.from("vendor_submissions").update({ confirmation_email_sent: true }).eq("id", submission.id);
  await sendEmail({
    to: adminRecipients(),
    ...adminNewVendorSubmission({
      companyName: input.companyName,
      contactPerson: input.contactPerson,
      website: input.website,
      adminUrl: `${siteUrl}/admin/marketplace/submissions/${submission.id}`,
    }),
  });

  return { status: "success", message: "Application received.", data: { emailSent: confirmation.ok, companyName: input.companyName } };
}

function matchesImageSignature(b: Uint8Array, ext: string) {
  if (ext === "png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (ext === "jpg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === "webp") return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45;
  return false;
}

// ---------------------------------------------------------------------------
// Community membership interest
// ---------------------------------------------------------------------------
export async function submitCommunityApplication(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "community", 3, 60 * 60 * 24);
  if (blocked) return blocked;

  const parsed = communityApplicationSchema.safeParse(formToObject(formData, ["interests"]));
  if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;

  const db = createServiceClient();
  const { error } = await db.from("community_applications").insert({
    full_name: input.fullName,
    email: input.email,
    phone: input.phone,
    company: input.company,
    designation: input.designation,
    leadership_role: input.leadershipRole,
    linkedin_url: input.linkedinUrl,
    city: input.city,
    interests: input.interests,
    message: input.message,
  });
  if (error) {
    console.error("[community] insert failed", error.message);
    return SERVER_ERROR;
  }
  await recordConsent({ purpose: "community", email: input.email, notice: CONSENT.community, source: "community_form" });
  await sendEmail({
    to: adminRecipients(),
    ...adminGenericAlert({
      title: `New community application: ${input.fullName}`,
      intro: "A technology leader has applied to join the InfoUnions community.",
      rows: [["Name", input.fullName], ["Role", input.leadershipRole], ["Designation", input.designation], ["Organisation", input.company]],
      adminUrl: `${siteUrl}/admin/community`,
    }),
  });
  return { status: "success", message: "Application received." };
}

// ---------------------------------------------------------------------------
// "Join our team" job application
// ---------------------------------------------------------------------------
const CV_TYPES = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" } as const;

export async function submitJobApplication(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "job-application", 5, 60 * 60 * 24);
  if (blocked) return blocked;

  const parsed = jobApplicationSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;
  const db = createServiceClient();

  // Either an open role, or one of the general areas.
  const { data: opening } = isUuid(input.role) ? await db.from("job_openings").select("id, title").eq("id", input.role).eq("is_open", true).maybeSingle() : { data: null };
  const applyingFor = opening?.title ?? JOB_AREAS.find((a) => a === input.role);
  if (!applyingFor) return { ...VALIDATION, fieldErrors: { role: "This role has closed. Please choose another option." } };

  // The type is worked out from the name and contents, because some computers don't report one for Word files.
  const cv = formData.get("cv");
  let cvPath: string | null = null;
  if (cv instanceof File && cv.size > 0) {
    const ext = cv.name.toLowerCase().match(/\.(pdf|docx)$/)?.[1] as keyof typeof CV_TYPES | undefined;
    if (!ext) return { ...VALIDATION, fieldErrors: { cv: "Your CV must be a PDF or Word (.docx) file." } };
    if (cv.size > 5 * 1024 * 1024) return { ...VALIDATION, fieldErrors: { cv: "Your CV must be 5 MB or smaller." } };
    const bytes = Buffer.from(await cv.arrayBuffer());
    const genuine = ext === "pdf" ? bytes.subarray(0, 1024).includes("%PDF-") : bytes.subarray(0, 4).equals(Buffer.from("PK\x03\x04", "latin1"));
    if (!genuine) return { ...VALIDATION, fieldErrors: { cv: "We couldn't read this file. Please save your CV as a PDF and try again." } };
    cvPath = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
    const { error: upErr } = await db.storage.from("applications").upload(cvPath, bytes, { contentType: CV_TYPES[ext], upsert: false });
    if (upErr) {
      console.error("[job-application] CV upload failed", upErr.message);
      return SERVER_ERROR;
    }
  }
  if (!cvPath && !input.linkedinUrl) return { ...VALIDATION, fieldErrors: { cv: "Add your CV or your LinkedIn profile." } };

  const { data: application, error } = await db
    .from("job_applications")
    .insert({
      opening_id: opening?.id ?? null, applying_for: applyingFor, full_name: input.fullName, email: input.email, phone: input.phone,
      city: input.city, linkedin_url: input.linkedinUrl, message: input.message, cv_path: cvPath,
    })
    .select("id")
    .single();
  if (error || !application) {
    console.error("[job-application] insert failed", error?.message);
    if (cvPath) await db.storage.from("applications").remove([cvPath]);
    return SERVER_ERROR;
  }

  await recordConsent({ purpose: "job", email: input.email, notice: CONSENT.job, source: "job_form", reference: application.id });
  const [confirmation] = await Promise.all([
    sendEmail({
      to: input.email,
      ...accountNotice({
        subject: `Your application to ${BRAND.name}`,
        heading: "We've received your application",
        intro: `Hello ${input.fullName}, thank you for your interest in joining ${BRAND.name}. Our team will read your application and contact you if there is a suitable role.`,
        rows: [["Applied for", applyingFor]],
        footnote: "To have your application deleted, reply to this email or contact us through the website.",
      }),
    }),
    sendEmail({
      to: adminRecipients(),
      replyTo: input.email,
      ...adminGenericAlert({
        title: `New job application: ${input.fullName}`,
        intro: "Someone has applied to join the team. Sign in to read it and download the CV.",
        rows: [["Name", input.fullName], ["Applied for", applyingFor], ["City", input.city], ["CV attached", cvPath ? "Yes" : "No, LinkedIn only"]],
        adminUrl: `${siteUrl}/admin/careers`,
      }),
    }),
  ]);
  return { status: "success", message: "Application received.", data: { emailSent: confirmation.ok } };
}

// ---------------------------------------------------------------------------
// Newsletter
// ---------------------------------------------------------------------------
export async function subscribeToNewsletter(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "newsletter", 5, 60 * 60);
  if (blocked) return blocked;
  const parsed = newsletterSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ...VALIDATION, message: undefined, fieldErrors: fieldErrors(parsed.error) };

  const db = createServiceClient();
  const { error } = await db
    .from("newsletter_subscribers")
    .upsert({ email: parsed.data.email, status: "subscribed", source: parsed.data.source ?? "website" }, { onConflict: "email" });
  if (error) {
    console.error("[newsletter] upsert failed", error.message);
    return SERVER_ERROR;
  }
  await recordConsent({ purpose: "newsletter", email: parsed.data.email, notice: CONSENT.newsletter, source: parsed.data.source ?? "website" });
  // Same message whether or not the address was already subscribed (avoids revealing who is on the list).
  return { status: "success", message: "Thank you for subscribing. You'll receive InfoUnions updates at this address." };
}

/** Stops the newsletter and all promotional contact for an address. Anyone can use it, because it can only ever stop contact. */
export async function unsubscribe(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "unsubscribe", 5, 60 * 60);
  if (blocked) return blocked;
  const parsed = newsletterSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ...VALIDATION, message: undefined, fieldErrors: fieldErrors(parsed.error) };
  const { error } = await createServiceClient().rpc("consent_unsubscribe", { p_email: parsed.data.email, p_notice: CONSENT.unsubscribe });
  if (error) {
    console.error("[unsubscribe] failed", error.message);
    return SERVER_ERROR;
  }
  return { status: "success", message: "Done." };
}

// ---------------------------------------------------------------------------
// Contact / partnership messages
// ---------------------------------------------------------------------------
export async function sendContactMessage(_: FormState, formData: FormData): Promise<FormState> {
  const blocked = await guard(formData, "contact", 5, 60 * 60);
  if (blocked) return blocked;
  const parsed = contactSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;

  const db = createServiceClient();
  const { error } = await db.from("contact_messages").insert({
    kind: input.kind,
    full_name: input.fullName,
    email: input.email,
    phone: input.phone,
    company: input.company,
    designation: input.designation,
    subject: input.subject,
    message: input.message,
  });
  if (error) {
    console.error("[contact] insert failed", error.message);
    return SERVER_ERROR;
  }
  await recordConsent({ purpose: "contact", email: input.email, notice: CONSENT.contact, source: "contact_form" });
  await sendEmail({
    to: adminRecipients(),
    replyTo: input.email,
    ...adminGenericAlert({
      title: `New ${input.kind} message from ${input.fullName}`,
      intro: input.subject ?? "A new message was sent through the website.",
      rows: [["Name", input.fullName], ["Email", input.email], ["Company", input.company], ["Message", input.message]],
      adminUrl: `${siteUrl}/admin/messages`,
    }),
  });
  return { status: "success", message: "Message sent." };
}
