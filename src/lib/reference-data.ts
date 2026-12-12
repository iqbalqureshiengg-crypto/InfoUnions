/**
 * Default categories and settings. These mirror
 * supabase/migrations/20261206000002_reference_data.sql and are used when the
 * database is not connected yet. Once Supabase is connected, the values in the
 * database (editable in the admin dashboard) are used instead.
 */
import type { ArticleCategory, SiteSettings, VendorCategory } from "./types";

export const DEFAULT_ARTICLE_CATEGORIES: ArticleCategory[] = [
  ["Cybersecurity", "cybersecurity"],
  ["Artificial Intelligence", "artificial-intelligence"],
  ["Enterprise Technology", "enterprise-technology"],
  ["Cloud Computing", "cloud-computing"],
  ["Digital Transformation", "digital-transformation"],
  ["Data Privacy", "data-privacy"],
  ["IT Leadership", "it-leadership"],
  ["Technology Innovation", "technology-innovation"],
].map(([name, slug]) => ({ id: slug, name, slug }));

const C = "Cybersecurity";
const AI = "Artificial Intelligence";
const CL = "Cloud & Infrastructure";
const ET = "Enterprise Technology";

export const VENDOR_CATEGORY_GROUPS = [C, AI, CL, ET] as const;

export const DEFAULT_VENDOR_CATEGORIES: VendorCategory[] = (
  [
    ["AI Security", "ai-security", [C, AI]],
    ["Application Security", "application-security", [C]],
    ["Cloud Security", "cloud-security", [C]],
    ["Network Security", "network-security", [C]],
    ["Endpoint Security", "endpoint-security", [C]],
    ["Identity & Access Management", "identity-access-management", [C]],
    ["Data Protection", "data-protection", [C]],
    ["Security Operations", "security-operations", [C]],
    ["Threat Intelligence", "threat-intelligence", [C]],
    ["Vulnerability Management", "vulnerability-management", [C]],
    ["Governance, Risk & Compliance", "governance-risk-compliance", [C]],
    ["Zero Trust Security", "zero-trust-security", [C]],
    ["Generative AI", "generative-ai", [AI]],
    ["AI Infrastructure", "ai-infrastructure", [AI]],
    ["Machine Learning", "machine-learning", [AI]],
    ["AI Governance", "ai-governance", [AI]],
    ["Enterprise AI", "enterprise-ai", [AI]],
    ["Cloud Computing", "cloud-computing", [CL]],
    ["Hybrid Cloud", "hybrid-cloud", [CL]],
    ["Cloud Infrastructure", "cloud-infrastructure", [CL]],
    ["Infrastructure Management", "infrastructure-management", [CL]],
    ["IT Infrastructure", "it-infrastructure", [CL]],
    ["Backup & Disaster Recovery", "backup-disaster-recovery", [CL]],
    ["ERP", "erp", [ET]],
    ["CRM", "crm", [ET]],
    ["IT Service Management", "it-service-management", [ET]],
    ["Data Analytics", "data-analytics", [ET]],
    ["Business Intelligence", "business-intelligence", [ET]],
    ["Digital Transformation", "digital-transformation", [ET]],
  ] as Array<[string, string, string[]]>
).map(([name, slug, groups]) => ({ id: slug, name, slug, groups }));

/** Categories highlighted on the homepage marketplace preview. */
export const FEATURED_MARKETPLACE_CATEGORIES = [
  "ai-security",
  "cloud-security",
  "identity-access-management",
  "data-protection",
  "network-security",
  "endpoint-security",
  "enterprise-ai",
  "it-infrastructure",
];

export const DEFAULT_SETTINGS: SiteSettings = {
  homepage: {
    hero_eyebrow: "Technology Leadership Ecosystem",
    hero_title: "Connecting Technology Leaders. Discovering What's Next.",
    hero_description:
      "InfoUnions is a technology leadership ecosystem connecting industry decision-makers, technology innovators and solution providers through knowledge, collaboration, networking and discovery.",
    marketplace_title: "Find the Right Technology Solutions for Your Business.",
    marketplace_description:
      "Search technology providers across cybersecurity, artificial intelligence, cloud and enterprise technology, then connect with them through InfoUnions.",
    newsletter_title: "Stay ahead of the technology curve.",
    newsletter_description:
      "Industry news, insights and event updates for technology leaders. No spam, unsubscribe at any time.",
  },
  about: {
    who_we_are:
      "InfoUnions is a technology leadership ecosystem that brings together CIOs, CISOs, CTOs, technology professionals, enterprise buyers and solution providers on one trusted platform.",
    mission:
      "To connect technology leaders, empower industry collaboration and simplify the discovery of innovative technology solutions.",
    vision:
      "To become a trusted global ecosystem for technology leadership, industry knowledge and enterprise solution discovery.",
    what_we_do:
      "We publish technology and cybersecurity insight, convene leaders through roundtables, summits and awards, and help enterprises discover the right technology solutions through the InfoUnions Marketplace.",
  },
  contact: { email: "", phone: "", address: "", partnerships_email: "", business_hours: "" },
  social: {
    linkedin: "https://www.linkedin.com/company/infounions/",
    x: "",
    youtube: "",
    instagram: "https://www.instagram.com/infounions/",
    facebook: "https://www.facebook.com/people/InfoUnions/61597439942395/",
  },
  seo: {
    site_title: "InfoUnions — Unite. Innovate. Influence.",
    site_description:
      "InfoUnions is a technology leadership ecosystem: technology & cybersecurity media, an exclusive leadership community, industry events and a B2B technology solutions marketplace.",
    keywords:
      "CIO, CISO, CTO, cybersecurity, technology leadership, enterprise technology, B2B marketplace, technology events India",
    og_image_url: "",
  },
};
