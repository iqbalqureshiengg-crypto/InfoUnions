/**
 * The exact words people agree to. Each form shows its text from here, and the
 * same text is saved with the answer, so the record always matches what was on
 * screen. Links use [label](/path). Safe to import anywhere.
 *
 * Have a privacy lawyer review these before changing or relying on them.
 */
import { BRAND } from "@/lib/constants";

const PRIVACY = "[Privacy Policy](/privacy)";

export const CONSENT = {
  account: (programme: string) =>
    `I agree to the [${programme} terms](/rewards/terms) and the ${PRIVACY}, and will follow my employer's policy on gifts and rewards.`,
  /** For people who can't share an official email address. */
  access: (programme: string) =>
    `I agree to the [${programme} terms](/rewards/terms) and the ${PRIVACY}, and will follow my employer's policy on gifts and rewards. I agree that the ${BRAND.name} team may look at my LinkedIn profile to confirm who I am and where I work.`,
  personalEmail: `Used to sign in, for password links and to ask whether you've changed jobs. We don't send offers to it or give it to vendors. See our ${PRIVACY}.`,
  gender: `Our team uses your gender only to plan events, such as programmes for women leaders. We don't give it to vendors. See our ${PRIVACY}.`,
  companyCheck: `I agree that the ${BRAND.name} team may look at my LinkedIn profile to confirm my new company. See our ${PRIVACY}.`,
  enquiry: (vendor: string) =>
    `I agree that ${BRAND.name} may store this inquiry and, after review, share my contact details and requirement with ${vendor} so they can respond. See our ${PRIVACY}.`,
  meeting: "I agree to share my industry and company size with this vendor and, once they can arrange meetings here, my name, designation, company, email and phone number too.",
  event: `I agree that ${BRAND.name} may store my details to manage this registration and contact me about the event. See our ${PRIVACY}.`,
  vendorListing: `I confirm the information is accurate and I'm authorised to represent this company. I understand the listing will only be published after ${BRAND.name} approves it. See our [Terms](/terms) and ${PRIVACY}.`,
  community: `I agree that ${BRAND.name} may store my details to review this application and contact me. See our ${PRIVACY}.`,
  job: `I agree that ${BRAND.name} may store my details and CV to consider me for a job, now or when a suitable role opens, and contact me about it. See our ${PRIVACY}.`,
  contact: `I agree that ${BRAND.name} may store my details to respond to this message. See our ${PRIVACY}.`,
  newsletter: `By subscribing you agree to receive ${BRAND.name} news and event updates by email. You can [unsubscribe](/unsubscribe) at any time. See our ${PRIVACY}.`,
  unsubscribe: `Stop the ${BRAND.name} newsletter, and calls, emails and messages about events, community activities, offers and vendor services.`,
} as const;

/** The one permission that is optional. Members answer yes or no; nothing is selected for them. */
export const MARKETING = {
  question: `May ${BRAND.name} invite you to exclusive CXO events, and tell you about community activities, offers and vendor services?`,
  detail: `We would use your name, email address and phone number to email, call or message you. You can have an account either way, and change your answer at any time in your account under Privacy. We'll still send messages you need, such as about your account or an event you've registered for. See our ${PRIVACY}.`,
  yes: "Yes, contact me",
  no: "No, please don't",
} as const;
export const marketingNotice = (granted: boolean) => `${MARKETING.question} ${MARKETING.detail} Answer: ${granted ? MARKETING.yes : MARKETING.no}`;
