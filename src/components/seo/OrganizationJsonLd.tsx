import { BRAND } from "@/lib/brand";
import { siteUrl } from "@/lib/env";
import type { SiteSettings } from "@/lib/types";

const toScript = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

/**
 * Sitewide Organization + WebSite structured data. `sameAs` lists the official
 * social profiles (from Settings → Social links) so search engines can tie
 * them to this site instead of similarly named companies. Organization is its
 * own top-level block so tools don't treat it as just the WebSite's publisher.
 */
export function OrganizationJsonLd({ settings }: { settings: SiteSettings }) {
  const sameAs = Object.values(settings.social).filter((url) => /^https:\/\//i.test(url));
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: BRAND.name,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/brand/infounize-logo-512.png`,
    description: settings.seo.site_description,
    ...(sameAs.length ? { sameAs } : {}),
  };
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: BRAND.name,
    url: `${siteUrl}/`,
    publisher: { "@id": `${siteUrl}/#organization` },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScript(organization) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScript(website) }} />
    </>
  );
}
