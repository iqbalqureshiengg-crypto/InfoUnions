/**
 * Names and labels for the rewards programme. Safe to import anywhere.
 *
 * To rename the programme or its currency, change REWARDS below (the programme
 * name follows BRAND.name in lib/constants.ts). No points, limits or rates live
 * in the code: they are all in the database and edited in Admin → Rewards.
 */
import { BRAND } from "@/lib/constants";
import { isWorkEmail } from "@/lib/utils";
import type { Database } from "@/lib/supabase/database.types";

export const REWARDS = {
  programme: `${BRAND.name} Rewards`,
  currency: "InfoPoints",
  /** The currency name in two parts, so it can be styled like the website's wordmark. */
  wordmark: ["Info", "Points"],
} as const;

type Tables = Database["public"]["Tables"];
export type RewardSettings = Tables["reward_settings"]["Row"];
export type RewardActivity = Tables["reward_activities"]["Row"];
export type RedemptionOption = Tables["redemption_options"]["Row"];
export type RewardTransaction = Tables["reward_transactions"]["Row"];
export type Wallet = Tables["member_wallets"]["Row"];
export type Member = Tables["members"]["Row"];
export type Meeting = Tables["vendor_meetings"]["Row"];

/** False until the "keep members through job changes" database file has been run. The website works without it, minus those features. */
export const continuityReady = (s: RewardSettings | undefined | null) => s?.company_check_months !== undefined;

/** How we know who a member is. `teamLink`: they confirmed with a link the team sent, so the inbox was never checked. */
export const verifiedBy = (m: Pick<Member, "email" | "approved_at" | "status">, teamLink = false) =>
  m.status === "pending" ? "Waiting for approval" : m.status === "rejected" ? "Not approved" : m.approved_at ? "Manually approved" : teamLink ? "Link from the team" : isWorkEmail(m.email) ? "Official email" : "Not checked";

/** What the website announces about an open quiz (from /api/quiz/live). */
export type LiveQuiz = {
  id: string; title: string; daily: boolean; closesIn: number; questions: number; minutes: number | null;
  points: number | null; prize: string | null; sponsor: string | null; signedIn: boolean; started: boolean;
};

export const points = (n: number | null | undefined) => (n ?? 0).toLocaleString("en-IN");
export const signedPoints = (n: number) => `${n > 0 ? "+" : "−"}${points(Math.abs(n))}`;
export const rupees = (n: number | string | null | undefined) =>
  Number(n ?? 0).toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });

export const PROFILE_FIELDS = [
  { key: "full_name", label: "Full name" },
  { key: "phone", label: "Phone number" },
  { key: "company", label: "Company" },
  { key: "designation", label: "Designation" },
  { key: "leadership_role", label: "Role" },
  { key: "industry", label: "Industry" },
  { key: "city", label: "City" },
  { key: "linkedin_url", label: "LinkedIn profile" },
] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number]["key"];

export const MEMBER_ROLES = [
  "CIO", "CISO", "CTO", "Chief Digital Officer", "IT Director", "Head of Information Security",
  "VP / AVP – IT or Security", "AGM / DGM / GM – IT", "IT Manager", "Cybersecurity Manager", "Technology Professional", "Other",
] as const;

export const INDUSTRIES = [
  "Banking & Financial Services", "Insurance", "IT & ITES", "Manufacturing", "Healthcare & Pharma", "Retail & E-commerce",
  "Telecom & Media", "Energy & Utilities", "Government & Public Sector", "Education", "Logistics & Transport", "Real Estate & Construction", "Other",
] as const;

/** Stored as the lower end of the range. */
export const COMPANY_SIZES = [
  { value: "1", label: "Under 100" }, { value: "100", label: "100 to 499" }, { value: "500", label: "500 to 999" },
  { value: "1000", label: "1,000 to 4,999" }, { value: "5000", label: "5,000 to 9,999" }, { value: "10000", label: "10,000 or more" },
] as const;

/** Optional. An empty answer means "Prefer not to say". */
export const GENDERS = [{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }] as const;
export type Gender = (typeof GENDERS)[number]["value"];
export const isGender = (v: unknown): v is Gender => GENDERS.some((g) => g.value === v);
export const genderLabel = (v: string | null | undefined) => GENDERS.find((g) => g.value === v)?.label ?? "";

/** What a vendor on the Free plan learns about who is asking, e.g. "An Insurance company with 5,000+ users". */
export function companyHint(m: { industry?: string | null; company_size?: number | null } | null | undefined) {
  const industry = m?.industry && m.industry !== "Other" ? `${m.industry} ` : "";
  const size = !m?.company_size ? "" : m.company_size === 1 ? " with under 100 users" : ` with ${m.company_size.toLocaleString("en-IN")}+ users`;
  return `${/^[AEIOU]/.test(industry) ? "An" : "A"} ${industry}company${size}`;
}

export const AUDIENCE_LEVELS = [
  { value: "c_level", label: "C-Level (CIO, CISO, CTO)" },
  { value: "c1_level", label: "C-1 Level (VP, AVP, AGM)" },
  { value: "manager", label: "Manager Level" },
] as const;
export const audienceLabel = (v: string) => AUDIENCE_LEVELS.find((a) => a.value === v)?.label ?? v;

export const ENQUIRY_STATUS: Record<string, string> = {
  submitted: "Submitted", under_review: "Under Review", validated: "Validated", rejected: "Rejected", disputed: "Disputed",
};
export const MEETING_STATUS: Record<string, string> = {
  requested: "Requested", scheduled: "Scheduled", awaiting: "Completed – Awaiting Confirmation", confirmed_by_member: "Confirmed by Member",
  confirmed_by_vendor: "Confirmed by Vendor", verified: "Verified", disputed: "Disputed", cancelled: "Cancelled",
};
/** A scheduled meeting becomes "awaiting confirmation" on its own once its time has passed. */
export function meetingStatus(m: { status: string; scheduled_at: string | null }) {
  return m.status === "scheduled" && m.scheduled_at && new Date(m.scheduled_at).getTime() <= Date.now() ? "awaiting" : m.status;
}
export const REDEMPTION_STATUS: Record<string, string> = {
  requested: "Requested", under_review: "Under Review", approved: "Approved", processing: "Processing",
  completed: "Completed", rejected: "Rejected", cancelled: "Cancelled",
};
export const FULFILMENT_STATUS: Record<string, string> = {
  awaiting_details: "Address needed", ready: "Ready to send", dispatched: "Dispatched", delivered: "Delivered", cancelled: "Cancelled",
};
export const TRANSACTION_KIND: Record<string, string> = {
  earn: "Earned", adjustment: "Adjustment", reversal: "Reversal", redemption: "Redemption", redemption_refund: "Points returned", expiry: "Expired",
};
export const TIE_BREAKERS = [
  { value: "fastest", label: "Fastest completion time" },
  { value: "earliest", label: "Earliest submission" },
  { value: "random", label: "Random draw" },
] as const;
export const CAMPAIGN_CATEGORIES = [
  { value: "challenge", label: "Challenge Sponsor" },
  { value: "rewards", label: "Rewards Sponsor" },
  { value: "event", label: "Event Rewards Partner" },
] as const;
export const BADGE_METRICS: Record<string, string> = {
  points_earned: "points earned", events_attended: "verified events", searches_rewarded: "companies explored", enquiries_validated: "valid enquiries",
  meetings_verified: "verified meetings", quizzes_taken: "quizzes taken", quizzes_won: "quizzes won", referrals_verified: "verified referrals",
};

/** Unusual activity that a person should look at. */
export const FLAG_KIND: Record<string, string> = {
  duplicate: "may be a second account of the same person", referral: "unusual referral", automated_search: "searches that look automated", copied_enquiry: "same text sent to several vendors",
};

export const DUPLICATE_SIGN: Record<string, string> = {
  same_phone: "same phone number", same_linkedin: "same LinkedIn profile", same_email_before: "has used the same email address",
};

/** Why something didn't earn points, in words a member can use. */
export const OUTCOME: Record<string, string> = {
  awarded: "Points credited",
  already_awarded: "Points already credited",
  programme_off: "The rewards programme isn't running",
  member_inactive: "Your account can't earn points right now",
  activity_disabled: "This activity isn't earning points at the moment",
  daily_limit: "Daily limit reached",
  monthly_limit: "Monthly limit reached",
  duplicate: "You already sent this vendor an enquiry recently",
  different_email: "The contact email doesn't match your account email",
  profile_incomplete: "Complete more of your profile first",
  vendor_conflict: "You can't earn points from a company you work for",
  repeat_vendor: "You already earned points for a recent meeting with this vendor",
  event_not_eligible: "This event isn't part of the rewards programme",
  no_member_account: "No member account with this email yet",
  gift: "Gift prize",
  rejected: "Not approved",
};
export const outcomeText = (v: string | null | undefined) => (v ? (OUTCOME[v] ?? v.replace(/_/g, " ")) : "");

/** How the activities are grouped into cards for members. */
export const EARN_GROUPS = [
  { id: "physical", title: "Attend in-person events", keys: ["event_physical_c_level", "event_physical_c1_level", "event_physical_manager"], href: "/events", cta: "See events",
    rule: "Register, then show your QR code at the venue. Points follow verified attendance, not registration." },
  { id: "virtual", title: "Attend virtual events", keys: ["event_virtual_c_level", "event_virtual_c1_level", "event_virtual_manager"], href: "/events", cta: "See events",
    rule: "Stay for the minimum attendance time set for the event." },
  { id: "search", title: "Explore technology companies", keys: ["company_search"], href: "/marketplace", cta: "Explore",
    rule: "Search the marketplace while signed in. Repeat searches for the same company don't count." },
  { id: "enquiry", title: "Submit vendor enquiries", keys: ["vendor_enquiry"], href: "/marketplace/search", cta: "Find a provider",
    rule: "Credited once the vendor confirms your enquiry is genuine and relevant." },
  { id: "meeting", title: "Meet solution providers", keys: ["vendor_meeting"], href: "/account/meetings", cta: "Request a meeting",
    rule: "Credited after you and the vendor both confirm the meeting took place." },
  { id: "quiz", title: "Win the daily quiz", keys: ["daily_quiz_win"], href: "/account/quizzes", cta: "Today's quiz",
    rule: "One attempt per quiz. The winner is announced after it closes." },
  { id: "profile", title: "Complete your profile", keys: ["profile_completion"], href: "/account/profile", cta: "Open profile",
    rule: "Credited once, when every required field is filled in." },
  { id: "referral", title: "Refer a professional", keys: ["referral"], href: "/account/referrals", cta: "Invite",
    rule: "Credited when the person you invite registers and completes verification." },
] as const;

/** Points text for a group of activities, e.g. "1,000 – 2,000" or "5". */
export function pointsRange(activities: RewardActivity[], keys: readonly string[]) {
  const values = activities.filter((a) => keys.includes(a.key) && a.enabled).map((a) => a.points);
  if (!values.length) return null;
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  return lo === hi ? points(lo) : `${points(lo)} – ${points(hi)}`;
}
export function limitText(a: RewardActivity | undefined) {
  if (!a) return null;
  if (a.daily_limit) return `Up to ${a.daily_limit} a day`;
  if (a.monthly_limit) return `Up to ${a.monthly_limit} a month`;
  return null;
}
