import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { OrganizationJsonLd } from "@/components/seo/OrganizationJsonLd";
import { getSiteSettings } from "@/lib/data/settings";
import { GoogleAnalytics } from "@next/third-parties/google";
import { gaMeasurementId, isSupabaseConfigured } from "@/lib/env";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <>
      <OrganizationJsonLd settings={settings} />
      {!isSupabaseConfigured() && (
        <div className="bg-brand px-4 py-2 text-center text-xs font-medium text-white">
          Preview mode: the database isn&apos;t connected yet, so this site is showing clearly labelled <strong>sample</strong> content and forms won&apos;t save.
        </div>
      )}
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} />
      {gaMeasurementId && <GoogleAnalytics gaId={gaMeasurementId} />}
    </>
  );
}
