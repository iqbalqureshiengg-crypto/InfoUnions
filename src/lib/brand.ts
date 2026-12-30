/**
 * The name, tagline and web address of the business.
 *
 * Changing the name? Start here: the logo, header, homepage, page titles and
 * addresses follow. Then see "Changing the name or domain" in docs/DEPLOYMENT.md
 * for the text, database and accounts that also mention it.
 */
export const BRAND = {
  name: "InfoUnize",
  /** The name in two parts, because the wordmark in the logo uses two colours. */
  wordmark: ["Info", "Unize"],
  tagline: "UNITE. INNOVATE. INFLUENCE.",
  secondary: "ONE NETWORK. INFINITE POSSIBILITIES.",
  /** The site is served on www; the bare domain only redirects there. */
  domain: "infounize.com",
  /**
   * The address before the name change. The site keeps using it until
   * NEXT_PUBLIC_SITE_URL is set to the new one, and forwards from it afterwards.
   */
  formerDomain: "infounions.com",
} as const;

/** Shown when a page is shared on LinkedIn or WhatsApp, unless the page or Admin → Settings names another picture. */
export const SHARE_IMAGE = { url: "/brand/infounize-share.png", width: 1200, height: 630, alt: BRAND.name };

/** Working name for the planned user circles. Change it here to change it everywhere; "User Circles" also fits. */
export const CIRCLES_NAME = "StackSabha";
