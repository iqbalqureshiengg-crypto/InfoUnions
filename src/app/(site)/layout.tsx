import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LiveQuizPopup } from "@/components/rewards/LiveQuizPopup";
import { getSiteSettings } from "@/lib/data/settings";
import { GoogleAnalytics } from "@next/third-parties/google";
import { getJobOpenings } from "@/lib/data/careers";
import { isProgrammeOn } from "@/lib/rewards/server";
import { gaMeasurementId, isSupabaseConfigured } from "@/lib/env";

// Every page shows the contact details and social links from Admin → Settings, so none may be kept for longer than this.
export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, rewards, openings] = await Promise.all([getSiteSettings(), isProgrammeOn(), getJobOpenings()]);
  return (
    <>
      {!isSupabaseConfigured() && (
        <div className="bg-brand px-4 py-2 text-center text-xs font-medium text-white">
          Preview mode: the database isn&apos;t connected yet, so this site is showing clearly labelled <strong>sample</strong> content and forms won&apos;t save.
        </div>
      )}
      <SiteHeader showRewards={rewards} />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} showRewards={rewards} showCareers={openings !== null} />
      {rewards && <LiveQuizPopup />}
      {gaMeasurementId && <GoogleAnalytics gaId={gaMeasurementId} />}
    </>
  );
}
