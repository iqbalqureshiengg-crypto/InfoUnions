import { z } from "zod";
import { BUDGET_OPTIONS, CONTACT_KINDS, LEADERSHIP_ROLES, TIMELINE_OPTIONS } from "./constants";
import { COMPANY_SIZES, GENDERS, INDUSTRIES, MEMBER_ROLES, type Gender } from "./rewards/config";
import { isWorkEmail } from "./utils";

export { isWorkEmail };

const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min <= 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : null));

export const email = z
  .string({ error: "Email is required." })
  .trim()
  .toLowerCase()
  .max(200)
  .pipe(z.email("Enter a valid email address."));

export const workEmail = email.refine(isWorkEmail, "Please use your official work email (not a personal address).");

export const phone = z
  .string({ error: "Phone number is required." })
  .trim()
  .regex(/^\+?[0-9][0-9\s\-()]{6,19}$/, "Enter a valid phone number, e.g. +91 98765 43210.");

export const url = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
  .pipe(z.url("Enter a valid website address.").refine((v) => /^https?:\/\//i.test(v), "Enter a valid website address."));

export const inquirySchema = z.object({
  vendorId: text("Vendor", 1, 100),
  fullName: text("Full name", 2, 120),
  email, // submitInquiry insists on a work address, except for members approved by hand
  phone,
  company: text("Company name", 2, 160),
  designation: text("Job designation", 2, 120),
  solutionRequired: text("Technology solution required", 2, 200),
  requirement: text("Requirement description", 20, 4000),
  budget: z.union([z.enum(BUDGET_OPTIONS), z.literal("")]).optional().transform((v) => v || null),
  timeline: z.union([z.enum(TIMELINE_OPTIONS), z.literal("")]).optional().transform((v) => v || null),
  categorySlug: optionalText(100),
  consent: z.literal("on", { error: "Please agree to the privacy terms to continue." }),
});

export const eventRegistrationSchema = z.object({
  eventId: text("Event", 1, 100),
  fullName: text("Full name", 2, 120),
  email,
  phone,
  company: text("Company", 2, 160),
  designation: text("Designation", 2, 120),
  consent: z.literal("on", { error: "Please agree to the privacy terms to continue." }),
});

export const vendorApplicationSchema = z.object({
  companyName: text("Company name", 2, 160),
  website: url,
  businessEmail: workEmail,
  contactPerson: text("Contact person", 2, 120),
  designation: text("Designation", 2, 120),
  phone,
  description: text("Company description", 40, 3000),
  categoryIds: z.array(z.string().min(1).max(100)).min(1, "Select at least one technology category.").max(12, "Select up to 12 categories."),
  solutionsOffered: text("Solutions offered", 5, 2000),
  headquarters: text("Headquarters", 2, 160),
  consent: z.literal("on", { error: "Please confirm the information is accurate and agree to the terms." }),
});

export const communityApplicationSchema = z.object({
  fullName: text("Full name", 2, 120),
  email,
  phone: z.string().trim().max(25).optional().transform((v) => v || null),
  company: text("Organisation", 2, 160),
  designation: text("Designation", 2, 120),
  leadershipRole: z.enum(LEADERSHIP_ROLES, { error: "Select your leadership role." }),
  linkedinUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => v || null)
    .refine((v) => !v || /^https?:\/\/([a-z]+\.)?linkedin\.com\//i.test(v), "Enter a valid LinkedIn profile URL."),
  city: optionalText(80),
  interests: z.array(z.string().max(60)).max(10).default([]),
  message: optionalText(2000),
  consent: z.literal("on", { error: "Please agree to the privacy terms to continue." }),
});

export const newsletterSchema = z.object({ email, source: optionalText(60) });

export const contactSchema = z.object({
  kind: z.enum(CONTACT_KINDS.map((k) => k.value) as [string, ...string[]]).default("general"),
  fullName: text("Full name", 2, 120),
  email,
  phone: z.string().trim().max(25).optional().transform((v) => v || null),
  company: optionalText(160),
  designation: optionalText(120),
  subject: optionalText(200),
  message: text("Message", 10, 4000),
  consent: z.literal("on", { error: "Please agree to the privacy terms to continue." }),
});

/** Turns zod errors into { fieldName: "message" } for showing under each field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Reads a FormData into a plain object; repeated keys (checkbox groups) become arrays. */
export function formToObject(formData: FormData, arrayKeys: string[] = []) {
  const obj: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const values = formData.getAll(key).filter((v): v is string => typeof v === "string");
    obj[key] = arrayKeys.includes(key) ? values : values[0];
  }
  for (const key of arrayKeys) if (!(key in obj)) obj[key] = [];
  return obj;
}

// ---------------------------------------------------------------------------
// Member accounts
// ---------------------------------------------------------------------------
/** Long rather than complicated, following current NIST guidance. */
export const newPassword = z.string().min(10, "Use at least 10 characters.").max(72, "Use at most 72 characters.");

const linkedin = z
  .string()
  .trim()
  .max(300)
  .optional()
  .transform((v) => (v ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : null))
  .refine((v) => !v || /^https:\/\/([a-z]+\.)?linkedin\.com\/in\/[^/\s]+/i.test(v), "Enter your LinkedIn profile link, e.g. https://linkedin.com/in/your-name.");

/** Asked, never assumed: leaving it blank is an error, and either answer is fine. */
export const marketingAnswer = z.enum(["yes", "no"], { error: "Please choose yes or no." }).transform((v) => v === "yes");

const emailDomain = (v: string) => v.split("@")[1]?.toLowerCase();
/** A second address is only useful if it doesn't stop working together with the first. */
const outsideCompany = (personal: string | null | undefined, work: string) => !personal || emailDomain(personal) !== emailDomain(work) || !isWorkEmail(work);
const OUTSIDE = "Use an address outside your company, such as your Gmail.";
const requiredLinkedin = linkedin.refine((v) => v !== null, "Enter your LinkedIn profile link.").transform((v) => v as string);

const gender = z.union([z.literal(""), z.enum(GENDERS.map((g) => g.value) as [Gender, ...Gender[]])]).optional().transform((v) => v || null);

const registration = z.object({
  fullName: text("Full name", 2, 120),
  email,
  phone,
  company: text("Company", 2, 160),
  designation: text("Designation", 2, 120),
  city: text("City", 2, 80),
  gender,
  referralCode: z.string().trim().toUpperCase().max(12).optional().transform((v) => v || null),
  marketing: marketingAnswer,
  consent: z.literal("on", { error: "Please agree to continue." }),
});
export const memberRegistrationSchema = registration
  .extend({ personalEmail: z.union([z.literal("").transform(() => null), email]).optional() })
  .refine((v) => outsideCompany(v.personalEmail, v.email), { path: ["personalEmail"], error: OUTSIDE });
/** Someone who can't share an official address. The team checks their LinkedIn profile instead. */
export const accessRequestSchema = registration.extend({ linkedinUrl: requiredLinkedin });

export const personalEmailSchema = (workEmailAddress: string | null) =>
  z.object({ email }).refine((v) => !workEmailAddress || outsideCompany(v.email, workEmailAddress), { path: ["email"], error: OUTSIDE });

const newCompany = { company: text("Company", 2, 160), designation: text("Designation", 2, 120) };
export const companyByEmailSchema = z.object({ ...newCompany, email: workEmail });
export const companyByReviewSchema = z.object({
  ...newCompany,
  linkedinUrl: requiredLinkedin,
  note: optionalText(1000),
  consent: z.literal("on", { error: "Please agree to continue." }),
});

const companySize = z.enum(COMPANY_SIZES.map((s) => s.value) as [string, ...string[]], { error: "Choose a size." }).transform(Number);
/** Asked with the first meeting request when the profile doesn't have them. */
export const companyFactsSchema = z.object({ industry: z.enum(INDUSTRIES, { error: "Choose an industry." }), companySize });

export const memberProfileSchema = z.object({
  fullName: text("Full name", 2, 120),
  phone: z.union([z.literal(""), phone]).optional().transform((v) => v || null),
  company: optionalText(160),
  designation: optionalText(120),
  leadershipRole: z.union([z.literal(""), z.enum(MEMBER_ROLES)]).optional().transform((v) => v || null),
  industry: z.union([z.literal(""), z.enum(INDUSTRIES)]).optional().transform((v) => v || null),
  companySize: z.union([z.literal("").transform(() => null), companySize]).optional().transform((v) => v ?? null),
  city: optionalText(80),
  gender,
  linkedinUrl: linkedin,
  leaderboardVisibility: z.enum(["named", "anonymous", "hidden"], { error: "Choose an option." }),
});

export const jobApplicationSchema = z.object({
  role: text("Role", 1, 100),
  fullName: text("Full name", 2, 120),
  email,
  phone,
  city: optionalText(80),
  linkedinUrl: linkedin,
  message: text("About you", 20, 4000),
  consent: z.literal("on", { error: "Please agree to the privacy terms to continue." }),
});

export const meetingRequestSchema = z.object({
  vendorId: z.uuid("Choose a vendor."),
  topic: text("Topic", 5, 160),
  agenda: text("What you'd like to discuss", 20, 2000),
  mode: z.enum(["in_person", "virtual"], { error: "Choose a format." }),
  consent: z.literal("on", { error: "Please agree to continue." }),
});

export const bankDetailsSchema = z
  .object({
    accountName: text("Account holder name", 2, 120),
    accountNumber: z.string().trim().regex(/^\d{9,18}$/, "Enter the account number (9 to 18 digits)."),
    accountNumberConfirm: z.string().trim(),
    ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid IFSC, e.g. HDFC0001234."),
    bankName: text("Bank name", 2, 120),
  })
  .refine((v) => v.accountNumber === v.accountNumberConfirm, { path: ["accountNumberConfirm"], error: "The account numbers don't match." });

export const deliverySchema = z.object({
  recipientName: text("Recipient name", 2, 120),
  phone,
  address: text("Delivery address", 15, 500),
});
