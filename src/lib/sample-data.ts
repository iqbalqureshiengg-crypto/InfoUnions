/**
 * SAMPLE CONTENT — FOR DEMONSTRATION ONLY
 * ---------------------------------------------------------------------------
 * Everything in this file is placeholder content used to show how the website
 * looks before real content is added. It is marked `isSample: true` and shown
 * with a visible "Sample" label on the website.
 *
 * - The articles are general explainers, not news. They cite no sources,
 *   statistics or real organisations.
 * - The vendors are fictional "Example" companies. Their websites point to
 *   example.com, a domain reserved for documentation.
 * - The events, venues and speakers are placeholders.
 *
 * `npm run seed:generate` turns this file into supabase/seed.sql so the same
 * sample content can be loaded into the database (and later deleted from the
 * admin dashboard with one click).
 */
import type { Article, EventItem, Vendor } from "./types";
import { DEFAULT_ARTICLE_CATEGORIES, DEFAULT_VENDOR_CATEGORIES } from "./reference-data";

const artCat = (slug: string) => DEFAULT_ARTICLE_CATEGORIES.find((c) => c.slug === slug) ?? null;
const venCat = (slug: string) => {
  const c = DEFAULT_VENDOR_CATEGORIES.find((x) => x.slug === slug);
  if (!c) throw new Error(`Unknown vendor category ${slug}`);
  return c;
};

type SampleArticleInput = Omit<Article, "id" | "category" | "isSample" | "seoTitle" | "seoDescription" | "featuredImageUrl" | "featuredImageAlt"> & {
  categorySlug: string;
};

const articleInputs: SampleArticleInput[] = [
  {
    title: "What a Practical Zero Trust Roadmap Usually Includes",
    slug: "sample-practical-zero-trust-roadmap",
    excerpt:
      "A plain-language walkthrough of the building blocks security leaders typically consider when moving toward a Zero Trust architecture.",
    categorySlug: "cybersecurity",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-11-28T05:30:00.000Z",
    readingMinutes: 4,
    isFeatured: true,
    isTrending: true,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

Zero Trust is less a single product and more a way of designing access: never assume a request is safe because of where it comes from, and verify every user, device and workload continuously.

## Start with identity

Most Zero Trust programmes begin by strengthening identity. That typically means a single source of truth for users, strong multi-factor authentication and clear ownership of privileged accounts.

## Understand your critical assets

Security teams usually map the applications and data that matter most to the business. Knowing what you are protecting makes it far easier to decide where to apply stricter controls first.

## Segment and limit access

Instead of broad network access, access is granted per application and per session, based on the user, their device health and the sensitivity of the resource.

## Monitor and improve

Zero Trust is iterative. Teams measure progress, review access regularly and refine policies as the organisation changes.

### Questions leaders often ask

- Which business processes would be most affected by stricter access policies?
- How will we measure progress in a way the board understands?
- Which existing tools can be reused before buying new ones?`,
  },
  {
    title: "Governing Generative AI in the Enterprise: Questions to Ask First",
    slug: "sample-governing-generative-ai-enterprise",
    excerpt:
      "Before scaling generative AI, technology leaders often start with a short list of governance questions. Here is a starting framework.",
    categorySlug: "artificial-intelligence",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-11-24T05:30:00.000Z",
    readingMinutes: 4,
    isFeatured: false,
    isTrending: true,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

Generative AI can speed up work across an organisation, but it also raises new questions about data, accountability and risk.

## Who owns AI decisions?

Many organisations create a cross-functional group, with technology, security, legal and business leaders, to approve use cases and set guardrails.

## What data can be used?

Clear rules on which data can be shared with AI tools, and where that data is processed, are usually among the first policies written.

## How are outputs reviewed?

For customer-facing or high-impact use cases, human review and clear escalation paths help catch errors before they cause harm.

## How will we measure value?

Defining success measures up front helps separate promising pilots from experiments that should be stopped.`,
  },
  {
    title: "Hybrid Cloud Decisions: A Framework for CIOs",
    slug: "sample-hybrid-cloud-decision-framework",
    excerpt:
      "How technology leaders can think about which workloads belong on-premises, in private cloud or in public cloud.",
    categorySlug: "cloud-computing",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-11-20T05:30:00.000Z",
    readingMinutes: 3,
    isFeatured: false,
    isTrending: false,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

Hybrid cloud gives organisations flexibility, but every workload placement decision involves trade-offs.

## Consider the workload

Latency needs, data residency rules, integration with legacy systems and expected growth all influence where a workload should run.

## Consider the operating model

Skills, tooling and support arrangements matter as much as technology. A consistent operating model across environments reduces complexity.

## Consider cost over time

Upfront and running costs often look different over a multi-year horizon, so leaders typically compare scenarios rather than single price points.`,
  },
  {
    title: "Building a Data Privacy Programme That Scales",
    slug: "sample-data-privacy-programme-that-scales",
    excerpt:
      "The common building blocks of a privacy programme, from data inventories to consent management and incident response.",
    categorySlug: "data-privacy",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-11-16T05:30:00.000Z",
    readingMinutes: 3,
    isFeatured: false,
    isTrending: true,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

A privacy programme helps an organisation handle personal data responsibly and meet its legal obligations.

## Know your data

A data inventory shows what personal data is collected, why, where it is stored and who can access it.

## Make consent and notices clear

Visitors and customers should understand what happens to their data. Clear notices and simple consent choices build trust.

## Prepare for incidents

A tested response plan helps teams act quickly and meet notification requirements if something goes wrong.`,
  },
  {
    title: "The Evolving Role of the CISO in the Boardroom",
    slug: "sample-evolving-role-of-the-ciso",
    excerpt:
      "Security leaders are increasingly expected to translate cyber risk into business language. A look at what that means in practice.",
    categorySlug: "it-leadership",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-11-12T05:30:00.000Z",
    readingMinutes: 3,
    isFeatured: false,
    isTrending: false,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

The CISO role has grown from a technical function into a business leadership position.

## Speaking the language of risk

Boards want to understand cyber risk in terms of business impact: revenue, operations, reputation and regulatory exposure.

## Partnering across the business

Effective security leaders build relationships with every function, so security is considered early rather than added at the end.

## Measuring what matters

A small set of meaningful measures, reported consistently, is usually more useful to a board than a long list of technical metrics.`,
  },
  {
    title: "Digital Transformation Is a People Programme",
    slug: "sample-digital-transformation-people-programme",
    excerpt:
      "Technology is only one part of transformation. Leadership, culture and skills often decide whether change succeeds.",
    categorySlug: "digital-transformation",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-11-08T05:30:00.000Z",
    readingMinutes: 3,
    isFeatured: false,
    isTrending: false,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

Digital transformation programmes are often described in terms of platforms and tools, but people decide whether they succeed.

## Lead with outcomes

Clear business outcomes help teams understand why change is happening and what success looks like.

## Invest in skills

Training and new ways of working give teams the confidence to adopt new tools.

## Change in steps

Delivering value in smaller increments builds momentum and lets leaders adjust course early.`,
  },
  {
    title: "Choosing an Endpoint Security Approach: Key Considerations",
    slug: "sample-endpoint-security-considerations",
    excerpt:
      "From device diversity to remote work, the factors technology teams weigh when evaluating endpoint protection.",
    categorySlug: "cybersecurity",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-11-04T05:30:00.000Z",
    readingMinutes: 3,
    isFeatured: false,
    isTrending: false,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

Endpoints such as laptops, servers and mobile devices are often where attacks begin.

## Know your device estate

Understanding the operating systems, ownership models and locations of devices shapes which approach fits.

## Detection and response

Teams usually look beyond prevention to how quickly suspicious activity can be detected, investigated and contained.

## Operational fit

Integration with existing security operations and the effort needed to run the tool day to day are as important as features.`,
  },
  {
    title: "Where Enterprise AI Delivers Value Today",
    slug: "sample-where-enterprise-ai-delivers-value",
    excerpt:
      "A look at the kinds of business processes where organisations commonly start with enterprise AI.",
    categorySlug: "technology-innovation",
    authorName: "InfoUnize Editorial (Sample)",
    publishedAt: "2026-10-30T05:30:00.000Z",
    readingMinutes: 3,
    isFeatured: false,
    isTrending: false,
    content: `> **Sample article.** This is demonstration content created to preview the InfoUnize website layout. It is not news and does not reference real organisations or data.

Organisations exploring enterprise AI often start with processes that are repetitive, document-heavy or rely on searching large amounts of information.

## Knowledge and search

Helping employees find answers across internal documents is a common early use case.

## Customer operations

Summarising conversations and drafting responses can help service teams work faster, with people reviewing the output.

## Software delivery

Engineering teams use AI assistance for code, testing and documentation, with established review practices in place.`,
  },
];

export const SAMPLE_ARTICLES: Article[] = articleInputs.map(({ categorySlug, ...a }) => ({
  ...a,
  id: a.slug,
  category: artCat(categorySlug),
  featuredImageUrl: null,
  featuredImageAlt: null,
  isSample: true,
  seoTitle: null,
  seoDescription: null,
}));

const sampleAgenda = [
  { time: "09:30", title: "Registration & welcome coffee" },
  { time: "10:00", title: "Opening remarks", description: "Welcome from the InfoUnize team." },
  { time: "10:15", title: "Leadership roundtable discussion", description: "Facilitated, closed-door discussion among participants." },
  { time: "11:30", title: "Networking break" },
  { time: "12:00", title: "Peer exchange: practical lessons", description: "Small-group conversations on shared challenges." },
  { time: "13:00", title: "Lunch & networking" },
];

const sampleSpeakers = [
  { name: "Speakers to be announced", designation: "Sample placeholder" },
];

const baseEvent = {
  description: "",
  endsAt: null,
  timezone: "Asia/Kolkata",
  venueAddress: null,
  virtualLinkNote: null,
  bannerUrl: null,
  agenda: sampleAgenda,
  speakers: sampleSpeakers,
  contactEmail: null,
  contactPhone: null,
  registrationOpen: true,
  isSample: true,
};

const desc = (what: string) => `> **Sample event.** This is demonstration content used to preview the InfoUnize events platform. Dates, venues and speakers are placeholders.

${what}

## Who should attend

Senior technology and security leaders, including CIOs, CISOs, CTOs, IT Directors and heads of digital transformation.

## Format

Discussions are held under the Chatham House Rule to encourage open, candid conversation.`;

export const SAMPLE_EVENTS: EventItem[] = [
  {
    ...baseEvent,
    id: "sample-ciso-roundtable-mumbai",
    slug: "sample-ciso-roundtable-mumbai",
    title: "CISO Roundtable: Securing the AI-Enabled Enterprise",
    summary: "A closed-door discussion for security leaders on protecting AI systems and data.",
    description: desc("An invitation-only roundtable for security leaders to discuss how organisations are approaching the security of AI systems, data and models."),
    eventType: "ciso-roundtable",
    format: "physical",
    startsAt: "2027-01-22T04:00:00.000Z",
    endsAt: "2027-01-22T08:00:00.000Z",
    city: "Mumbai",
    venue: "Venue to be announced",
    isFeatured: true,
  },
  {
    ...baseEvent,
    id: "sample-cio-roundtable-bengaluru",
    slug: "sample-cio-roundtable-bengaluru",
    title: "CIO Roundtable: Modernising Core Platforms",
    summary: "Technology leaders exchange approaches to modernising legacy systems.",
    description: desc("A leadership roundtable on modernising core business platforms while keeping operations stable."),
    eventType: "cio-roundtable",
    format: "physical",
    startsAt: "2027-02-05T04:00:00.000Z",
    endsAt: "2027-02-05T08:00:00.000Z",
    city: "Bengaluru",
    venue: "Venue to be announced",
    isFeatured: true,
  },
  {
    ...baseEvent,
    id: "sample-cybersecurity-summit-delhi",
    slug: "sample-cybersecurity-summit-delhi",
    title: "InfoUnize Cybersecurity Summit",
    summary: "A full-day summit bringing together the security community.",
    description: desc("A full-day summit featuring keynotes, panel discussions and networking for the cybersecurity community."),
    eventType: "cybersecurity-summit",
    format: "hybrid",
    startsAt: "2027-03-12T03:30:00.000Z",
    endsAt: "2027-03-12T11:30:00.000Z",
    city: "New Delhi",
    venue: "Venue to be announced",
    virtualLinkNote: "Online access details will be emailed to registered participants.",
    isFeatured: true,
  },
  {
    ...baseEvent,
    id: "sample-cto-forum-virtual",
    slug: "sample-cto-forum-virtual",
    title: "CTO Forum: Engineering Leadership in the AI Era",
    summary: "A virtual forum for CTOs on engineering teams, platforms and AI.",
    description: desc("A virtual forum where engineering leaders discuss how AI is changing software delivery and team structures."),
    eventType: "cto-forum",
    format: "virtual",
    startsAt: "2027-02-18T10:30:00.000Z",
    endsAt: "2027-02-18T12:00:00.000Z",
    city: "Online",
    venue: "Virtual event",
    virtualLinkNote: "Joining details will be emailed to registered participants.",
    isFeatured: false,
  },
  {
    ...baseEvent,
    id: "sample-technology-roadshow-pune",
    slug: "sample-technology-roadshow-pune",
    title: "Technology Roadshow: Cloud & Infrastructure",
    summary: "An evening of solution showcases and peer networking.",
    description: desc("A roadshow stop featuring solution showcases and conversations on cloud and infrastructure modernisation."),
    eventType: "technology-roadshow",
    format: "physical",
    startsAt: "2027-04-09T12:30:00.000Z",
    endsAt: "2027-04-09T16:00:00.000Z",
    city: "Pune",
    venue: "Venue to be announced",
    isFeatured: false,
  },
  {
    ...baseEvent,
    id: "sample-leadership-awards-2027",
    slug: "sample-leadership-awards-2027",
    title: "InfoUnize Technology Leadership Awards",
    summary: "Recognising leaders who drive meaningful technology outcomes.",
    description: desc("An awards evening recognising technology and security leaders. Nomination details will be announced."),
    eventType: "leadership-awards",
    format: "physical",
    startsAt: "2027-05-21T13:00:00.000Z",
    endsAt: "2027-05-21T17:00:00.000Z",
    city: "Mumbai",
    venue: "Venue to be announced",
    isFeatured: false,
  },
  {
    ...baseEvent,
    id: "sample-networking-meetup-hyderabad",
    slug: "sample-networking-meetup-hyderabad",
    title: "Technology Leaders Networking Meetup",
    summary: "An informal evening meetup for the technology community.",
    description: desc("An informal networking evening for technology leaders and professionals."),
    eventType: "networking-meetup",
    format: "physical",
    startsAt: "2026-10-16T13:00:00.000Z",
    endsAt: "2026-10-16T16:00:00.000Z",
    city: "Hyderabad",
    venue: "Venue to be announced",
    registrationOpen: false,
    isFeatured: false,
  },
];

type SampleVendorInput = {
  name: string;
  slug: string;
  shortDescription: string;
  about: string;
  headquarters: string;
  city: string;
  categories: string[];
  solutions: Array<[string, string, string]>; // name, description, category slug
  createdAt: string;
};

const vendorInputs: SampleVendorInput[] = [
  {
    name: "Example Shield Labs",
    slug: "sample-example-shield-labs",
    shortDescription: "Fictional sample vendor offering AI security and application security solutions.",
    about: "Example Shield Labs is a fictional company used to demonstrate the InfoUnize Marketplace. It does not exist.",
    headquarters: "Bengaluru, India",
    city: "Bengaluru",
    categories: ["ai-security", "application-security"],
    solutions: [
      ["AI Model Protection (sample)", "Sample solution description: protects AI models and pipelines.", "ai-security"],
      ["Secure Code Review (sample)", "Sample solution description: application security testing.", "application-security"],
    ],
    createdAt: "2026-11-30T05:30:00.000Z",
  },
  {
    name: "Example CloudGuard Systems",
    slug: "sample-example-cloudguard-systems",
    shortDescription: "Fictional sample vendor offering cloud security and zero trust solutions.",
    about: "Example CloudGuard Systems is a fictional company used to demonstrate the InfoUnize Marketplace. It does not exist.",
    headquarters: "Mumbai, India",
    city: "Mumbai",
    categories: ["cloud-security", "zero-trust-security", "network-security"],
    solutions: [
      ["Cloud Posture Manager (sample)", "Sample solution description: cloud configuration monitoring.", "cloud-security"],
      ["Zero Trust Access Gateway (sample)", "Sample solution description: application-level access control.", "zero-trust-security"],
    ],
    createdAt: "2026-11-26T05:30:00.000Z",
  },
  {
    name: "Example Identity Works",
    slug: "sample-example-identity-works",
    shortDescription: "Fictional sample vendor offering identity and access management solutions.",
    about: "Example Identity Works is a fictional company used to demonstrate the InfoUnize Marketplace. It does not exist.",
    headquarters: "Pune, India",
    city: "Pune",
    categories: ["identity-access-management", "governance-risk-compliance"],
    solutions: [
      ["Workforce Identity Platform (sample)", "Sample solution description: single sign-on and MFA.", "identity-access-management"],
      ["Access Review Automation (sample)", "Sample solution description: periodic access certification.", "governance-risk-compliance"],
    ],
    createdAt: "2026-11-20T05:30:00.000Z",
  },
  {
    name: "Example DataVault Technologies",
    slug: "sample-example-datavault-technologies",
    shortDescription: "Fictional sample vendor offering data protection and backup solutions.",
    about: "Example DataVault Technologies is a fictional company used to demonstrate the InfoUnize Marketplace. It does not exist.",
    headquarters: "Hyderabad, India",
    city: "Hyderabad",
    categories: ["data-protection", "backup-disaster-recovery"],
    solutions: [
      ["Data Loss Prevention Suite (sample)", "Sample solution description: sensitive data discovery and protection.", "data-protection"],
      ["Immutable Backup Service (sample)", "Sample solution description: ransomware-resilient backups.", "backup-disaster-recovery"],
    ],
    createdAt: "2026-11-14T05:30:00.000Z",
  },
  {
    name: "Example Endpoint Defence Co.",
    slug: "sample-example-endpoint-defence",
    shortDescription: "Fictional sample vendor offering endpoint security and security operations solutions.",
    about: "Example Endpoint Defence Co. is a fictional company used to demonstrate the InfoUnize Marketplace. It does not exist.",
    headquarters: "Chennai, India",
    city: "Chennai",
    categories: ["endpoint-security", "security-operations", "threat-intelligence"],
    solutions: [
      ["Endpoint Detection & Response (sample)", "Sample solution description: detect and contain endpoint threats.", "endpoint-security"],
      ["Managed SOC (sample)", "Sample solution description: round-the-clock monitoring service.", "security-operations"],
    ],
    createdAt: "2026-11-08T05:30:00.000Z",
  },
  {
    name: "Example Enterprise AI Studio",
    slug: "sample-example-enterprise-ai-studio",
    shortDescription: "Fictional sample vendor offering enterprise AI and generative AI solutions.",
    about: "Example Enterprise AI Studio is a fictional company used to demonstrate the InfoUnize Marketplace. It does not exist.",
    headquarters: "New Delhi, India",
    city: "New Delhi",
    categories: ["enterprise-ai", "generative-ai", "ai-governance"],
    solutions: [
      ["Knowledge Assistant (sample)", "Sample solution description: enterprise search with generative AI.", "generative-ai"],
      ["AI Governance Console (sample)", "Sample solution description: policies and oversight for AI use.", "ai-governance"],
    ],
    createdAt: "2026-11-02T05:30:00.000Z",
  },
  {
    name: "Example InfraOps Solutions",
    slug: "sample-example-infraops-solutions",
    shortDescription: "Fictional sample vendor offering IT infrastructure and service management solutions.",
    about: "Example InfraOps Solutions is a fictional company used to demonstrate the InfoUnize Marketplace. It does not exist.",
    headquarters: "Gurugram, India",
    city: "Gurugram",
    categories: ["it-infrastructure", "hybrid-cloud", "it-service-management"],
    solutions: [
      ["Hybrid Infrastructure Monitoring (sample)", "Sample solution description: unified monitoring across environments.", "it-infrastructure"],
      ["Service Desk Platform (sample)", "Sample solution description: IT service management workflows.", "it-service-management"],
    ],
    createdAt: "2026-10-27T05:30:00.000Z",
  },
];

export const SAMPLE_VENDORS: Vendor[] = vendorInputs.map((v) => ({
  id: v.slug,
  name: v.name,
  slug: v.slug,
  logoUrl: null,
  shortDescription: v.shortDescription,
  about: v.about,
  overview:
    "This is a fictional sample profile. Real vendor profiles are added after the company applies through “List Your Company” and is approved by the InfoUnize team.",
  website: "https://example.com",
  headquarters: v.headquarters,
  city: v.city,
  country: "India",
  publicEmail: null,
  publicPhone: null,
  categories: v.categories.map(venCat),
  solutions: v.solutions.map(([name, description, cat], i) => ({
    id: `${v.slug}-${i}`,
    name,
    description,
    categoryId: venCat(cat).id,
  })),
  isSample: true,
  createdAt: v.createdAt,
}));

// ---------------------------------------------------------------------------
// Vendor portal demo, for showing the portal to providers in sales meetings.
// Never saved in the database, so it can't reach reports, emails or the
// marketplace. Everyone in it is made up.
// ---------------------------------------------------------------------------
export const DEMO_COMPANY = "Example Technologies";

const DEMO_VISITORS = [3, 5, 4, 2, 1, 6, 8, 7, 5, 9, 4, 2, 7, 10, 12, 9, 11, 5, 3, 8, 13, 12, 15, 10, 6, 4, 14, 17, 16, 12];
const person = (name: string, designation: string, company: string, industry: string, company_size: number, n: number) => ({
  full_name: `${name} (Sample)`, designation, company, industry, company_size, email: `${name.toLowerCase()}@example.com`, phone: `+91 00000 0000${n}`,
});
const DEMO_PEOPLE = [
  person("Aarav", "Chief Information Officer", "Example Bank", "Banking & Financial Services", 5000, 1),
  person("Meera", "Chief Information Security Officer", "Example Insurance", "Insurance", 1000, 2),
  person("Kabir", "Head of IT Infrastructure", "Example Motors", "Manufacturing", 10000, 3),
  person("Diya", "Chief Technology Officer", "Example Hospitals", "Healthcare & Pharma", 500, 4),
];

/** Dates follow today, so the demo never looks old. On Free the same rules hide the same details as for a real vendor. */
export function samplePortal(premium: boolean) {
  const now = Date.now();
  const at = (days: number) => new Date(now + days * 86400_000).toISOString();
  const shared = (days: number) => (premium ? at(days) : null);
  const [bank, insurance, motors, hospital] = DEMO_PEOPLE;
  const meeting = { agenda: null as string | null, preferred_times: null as string | null, scheduled_at: null as string | null, meeting_details: null as string | null, status: "requested", vendor_completed: null as boolean | null, cancel_reason: null as string | null, resolution_note: null as string | null };
  const enquiry = (p: (typeof DEMO_PEOPLE)[number], id: string, days: number, status: string, solution: string, requirement: string, budget: string | null, timeline: string | null) => ({
    inquiry_id: id, status, released_at: at(days) as string | null, rejection_reason: null as string | null, resolution_note: null as string | null,
    member: { industry: p.industry as string | null, company_size: p.company_size as number | null },
    inquiry: { reference: `SAMPLE-${id.slice(-2)}`, buyer_name: p.full_name, buyer_designation: p.designation, buyer_company: p.company, buyer_email: p.email, buyer_phone: p.phone, solution_required: solution, requirement, budget, timeline, contact_shared_at: shared(days) },
  });
  return {
    isSample: true as const,
    stats: {
      days: DEMO_VISITORS.map((visitors, i) => ({ day: new Date(now + 5.5 * 3600_000 - (DEMO_VISITORS.length - 1 - i) * 86400_000).toISOString().slice(0, 10), visitors })),
      visitors: DEMO_VISITORS.reduce((a, b) => a + b, 0),
      members: 14,
    },
    meetings: [
      { ...meeting, id: "sample-meeting-1", reference: "SAMPLE-M1", mode: "virtual", topic: "Cloud security assessment", agenda: "We are moving core applications to the cloud and want to compare approaches.", preferred_times: ([[3, "05:30"], [4, "09:30"], [6, "06:00"]] as const).map(([d, t]) => `${at(d).slice(0, 10)}T${t}:00.000Z`).join(","), created_at: at(-1), contact_shared_at: shared(-1), member: bank },
      { ...meeting, id: "sample-meeting-2", reference: "SAMPLE-M2", mode: "in_person", topic: "Identity and access management", agenda: "Single sign-on for our plants and dealer network.", created_at: at(-3), contact_shared_at: shared(-3), member: motors, ...(premium && { status: "scheduled", scheduled_at: `${at(4).slice(0, 10)}T05:30:00.000Z`, meeting_details: "Sample address, Mumbai" }) },
    ],
    enquiries: [
      enquiry(insurance, "sample-enquiry-01", -2, "under_review", "Data protection platform", "We need to classify and protect customer data across our policy and claims systems.", "₹25 lakh to ₹50 lakh", "Within 3 months"),
      enquiry(hospital, "sample-enquiry-02", -9, premium ? "validated" : "under_review", "Endpoint security", "Endpoint protection for hospital workstations and shared devices.", null, "Within 6 months"),
    ],
  };
}
