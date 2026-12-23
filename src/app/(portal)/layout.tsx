import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getSiteSettings } from "@/lib/data/settings";
import { isProgrammeOn } from "@/lib/rewards/server";

// The website's usual header and footer, without analytics: these are personal pages.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const [settings, rewards] = await Promise.all([getSiteSettings(), isProgrammeOn()]);
  return (
    <>
      <SiteHeader showRewards={rewards} />
      <main id="main" className="bg-paper/50">{children}</main>
      <SiteFooter settings={settings} showRewards={rewards} />
    </>
  );
}
