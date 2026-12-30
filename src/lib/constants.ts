import { BRAND } from "./brand";

export { BRAND };

export const MAIN_NAV = [
  { label: "Home", href: "/" },
  { label: "News & Insights", href: "/news" },
  { label: "Events", href: "/events" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Community", href: "/community" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
] as const;

export const EVENT_TYPES = [
  { value: "cio-roundtable", label: "CIO Roundtable", plural: "CIO Roundtables" },
  { value: "ciso-roundtable", label: "CISO Roundtable", plural: "CISO Roundtables" },
  { value: "cto-forum", label: "CTO Forum", plural: "CTO Forums" },
  { value: "cybersecurity-summit", label: "Cybersecurity Summit", plural: "Cybersecurity Summits" },
  { value: "technology-roadshow", label: "Technology Roadshow", plural: "Technology Roadshows" },
  { value: "leadership-awards", label: "Leadership Awards", plural: "Leadership Awards" },
  { value: "networking-meetup", label: "Networking Meetup", plural: "Networking Meetups" },
] as const;

export type EventType = (typeof EVENT_TYPES)[number]["value"];

export function eventTypeLabel(value: string) {
  return EVENT_TYPES.find((t) => t.value === value)?.label ?? value;
}

export const EVENT_FORMATS = [
  { value: "physical", label: "Physical" },
  { value: "virtual", label: "Virtual" },
  { value: "hybrid", label: "Hybrid" },
] as const;

export function eventFormatLabel(value: string) {
  return EVENT_FORMATS.find((f) => f.value === value)?.label ?? value;
}

export const INQUIRY_STATUSES = [
  { value: "new", label: "New" },
  { value: "under_review", label: "Under Review" },
  { value: "qualified", label: "Qualified" },
  { value: "forwarded", label: "Forwarded to Vendor" },
  { value: "in_progress", label: "In Progress" },
  { value: "closed", label: "Closed" },
  { value: "rejected", label: "Rejected" },
] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number]["value"];

export function inquiryStatusLabel(value: string) {
  return INQUIRY_STATUSES.find((s) => s.value === value)?.label ?? value;
}

export const BUDGET_OPTIONS = [
  "Under ₹10 lakh",
  "₹10 – 50 lakh",
  "₹50 lakh – 1 crore",
  "₹1 – 5 crore",
  "Above ₹5 crore",
  "Not decided yet",
] as const;

export const TIMELINE_OPTIONS = [
  "Immediately",
  "Within 3 months",
  "3 – 6 months",
  "6 – 12 months",
  "Just exploring",
] as const;

export const LEADERSHIP_ROLES = [
  "CIO",
  "CISO",
  "CTO",
  "Chief Digital Officer",
  "IT Director",
  "Head of Information Security",
  "Cybersecurity Leader",
  "Digital Transformation Leader",
  "Other Technology Leader",
] as const;

export const COMMUNITY_INTERESTS = [
  "Executive Roundtables",
  "Leadership Networking",
  "Industry Discussions",
  "Technology Summits",
  "Knowledge Sharing",
  "Speaking Opportunities",
  "Industry Awards",
] as const;

/** Where someone can ask to work when no open role fits. */
export const JOB_AREAS = ["Events & community", "News & content", "Marketplace & partnerships", "Marketing & design", "Technology", "Operations", "Something else"] as const;
export const JOB_STATUSES = ["new", "reviewing", "shortlisted", "hired", "declined"] as const;
export const CV_ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const CONTACT_KINDS = [
  { value: "general", label: "General enquiry" },
  { value: "partnership", label: "Partnership" },
  { value: "sponsorship", label: "Event sponsorship" },
  { value: "advertising", label: "Advertising & media" },
  { value: "media", label: "Press & editorial" },
] as const;

export const ADMIN_ROLES = [
  { value: "admin", label: "Administrator", description: "Full access, including team and website settings." },
  { value: "editor", label: "Editor", description: "News, events, registrations, quizzes and newsletter." },
  { value: "sales", label: "Sales / Marketplace", description: "Vendors, submissions, inquiries, community, messages and reward disputes." },
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number]["value"];

/** Vendor portal logins with made-up data, for sales meetings. No mailbox is needed: nothing is ever sent to them. */
export const DEMO_LOGINS = [
  { email: `demo-free@${BRAND.domain}`, slug: "demo-portal-free", plan: "free", label: "Free plan" },
  { email: `demo-premium@${BRAND.domain}`, slug: "demo-portal-premium", plan: "premium", label: "Premium plan" },
] as const;

export const isDemoLogin = (email: string | null | undefined) => DEMO_LOGINS.some((d) => d.email === email?.toLowerCase());

/** Which roles can open which admin module. Enforced on the server and in the database. */
export const ROLE_ACCESS = {
  overview: ["admin", "editor", "sales"],
  articles: ["admin", "editor"],
  events: ["admin", "editor"],
  registrations: ["admin", "editor", "sales"],
  marketplace: ["admin", "sales"],
  inquiries: ["admin", "sales"],
  community: ["admin", "sales"],
  messages: ["admin", "sales"],
  newsletter: ["admin", "editor"],
  /** Open roles, job applications and CVs. */
  careers: ["admin"],
  /** Points, members, redemptions, gifts, sponsors, rules and reports. */
  rewards: ["admin"],
  /** Enquiry and meeting disputes. */
  rewards_review: ["admin", "sales"],
  rewards_quizzes: ["admin", "editor"],
  settings: ["admin"],
  team: ["admin"],
} as const satisfies Record<string, readonly AdminRole[]>;

export type AdminModule = keyof typeof ROLE_ACCESS;
