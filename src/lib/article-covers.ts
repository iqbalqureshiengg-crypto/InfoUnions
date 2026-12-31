/**
 * Covers made for the launch articles, by slug. The files are in /public/covers.
 * A featured image uploaded in Admin → Articles always wins over these.
 */
const COVERS: Record<string, { url: string; alt: string }> = {
  "infounize-launch": { url: "/covers/infounize-launch.png", alt: "InfoUnize is here, 1 January 2027" },
  "dpdp-compliance-checklist-it-teams": { url: "/covers/dpdp-compliance-checklist-it-teams.png", alt: "DPDP Rules 2025: compliance checklist for IT teams" },
  "cert-in-6-hour-incident-reporting": { url: "/covers/cert-in-6-hour-incident-reporting.png", alt: "CERT-In 6-hour rule: what to prepare before an incident" },
  "it-vendor-evaluation-checklist": { url: "/covers/it-vendor-evaluation-checklist.png", alt: "10 questions to ask before you choose an IT vendor" },
};

export const articleCover = (slug: string) => COVERS[slug] ?? null;
