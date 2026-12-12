import { siteUrl } from "@/lib/env";
import type { SiteSettings } from "@/lib/types";

/**
 * Sitewide Organization + WebSite structured data. `sameAs` lists the official
 * social profiles (from Settings → Social links) so search engines can tie
 * them to this site instead of similarly named companies.
 */
export function OrganizationJsonLd({ settings }: { settings: SiteSettings }) {
  const sameAs = Object.values(settings.social).filter((url) => /^https:\/\//i.test(url));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "InfoUnions",
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/brand/infounions-logo-512.png`,
          width: 512,
          height: 512,
        },
        description: settings.seo.site_description,
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "InfoUnions",
        url: siteUrl,
        publisher: { "@id": `${siteUrl}/#organization` },
      },
    ],
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
  );
}
