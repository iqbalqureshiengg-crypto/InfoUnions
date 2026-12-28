/**
 * Central place for reading configuration. Every integration checks here
 * whether it has been configured, so the website can run safely (with clearly
 * labelled sample content) before Supabase and Resend are connected.
 */

import { BRAND } from "./brand";

/**
 * The live address, used for canonical links, the sitemap, robots.txt and email
 * links. The former one stays in use until NEXT_PUBLIC_SITE_URL names the new
 * domain, so nothing points at the new domain before it is connected.
 */
const NEW_SITE_URL = `https://www.${BRAND.domain}`;
const FORMER_SITE_URL = `https://www.${BRAND.formerDomain}`;

/**
 * Hosting providers hand out temporary preview addresses (for example
 * `*.hostingersite.com`). If NEXT_PUBLIC_SITE_URL still points at one of
 * those, Google would be told that the temporary address is the real one, so
 * we fall back to the former domain instead.
 */
const TEMPORARY_HOST = /\.(hostingersite\.com|vercel\.app)$/i;

function resolveSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  const fallback = process.env.NODE_ENV === "production" ? FORMER_SITE_URL : "http://localhost:3000";
  if (!configured) return fallback;
  try {
    const { hostname } = new URL(configured); // always lower case
    // The site is served on www; the bare domain only redirects there.
    if (hostname === BRAND.domain || hostname === `www.${BRAND.domain}`) return NEW_SITE_URL;
    if (hostname === BRAND.formerDomain || TEMPORARY_HOST.test(hostname)) return FORMER_SITE_URL;
  } catch {
    return fallback;
  }
  return configured;
}

export const siteUrl = resolveSiteUrl();

/** True once NEXT_PUBLIC_SITE_URL names the new domain. The former domain then forwards to it. */
export const movedToNewDomain = siteUrl === NEW_SITE_URL;

/** Google Analytics 4 measurement ID, e.g. G-ABC123XYZ. Analytics stays off until it is set. */
const gaId = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "").trim().toUpperCase();
export const gaMeasurementId = /^G-[A-Z0-9]+$/.test(gaId) ? gaId : "";

/** Google Search Console "HTML tag" verification code (only the content="..." value). */
export const googleSiteVerification = (process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "")
  .trim()
  .replace(/^[\s\S]*content=["']([^"']+)["'][\s\S]*$/, "$1");

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabasePublishableKey);
}
