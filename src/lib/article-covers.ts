/**
 * 3D covers made for the launch articles, by slug. The files are in /public/covers:
 * one still picture each, and a folder of frames that turn the object on the article page.
 * A featured image uploaded in Admin → Articles always wins over these.
 */
const COVERS: Record<string, { alt: string }> = {
  "infounize-launch": { alt: "InfoUnize is here, 1 January 2027" },
  "dpdp-compliance-checklist-it-teams": { alt: "DPDP Rules 2025: compliance checklist for IT teams" },
  "cert-in-6-hour-incident-reporting": { alt: "CERT-In 6-hour rule: what to prepare before an incident" },
  "it-vendor-evaluation-checklist": { alt: "10 questions to ask before you choose an IT vendor" },
};

export const COVER_FRAMES = 13;

export function articleCover(slug: string) {
  const cover = COVERS[slug];
  return cover ? { url: `/covers/${slug}.jpg`, alt: cover.alt, frames: `/covers/${slug}` } : null;
}
