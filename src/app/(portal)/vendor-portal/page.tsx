import Link from "next/link";
import { CalendarClock, Eye, Inbox, Lock, Users } from "lucide-react";
import { Card, Empty, PageTitle, Stat } from "@/components/account/AccountUI";
import { Locked } from "@/components/vendor/Locked";
import { VisitorChart } from "@/components/vendor/VisitorChart";
import { requireVendorUser } from "@/lib/member-auth";
import { createServiceClient } from "@/lib/supabase/service";
import { getVendorPlan, getViewStats, STATS_DAYS, withoutNumbers, type ChartDay } from "@/lib/vendor-plan";

export default async function VendorOverview() {
  const vendor = await requireVendorUser();
  const db = createServiceClient();
  const since = new Date(new Date().getTime() - STATS_DAYS * 86400_000).toISOString();
  const [{ premium }, stats, { count: enquiries }, { count: meetings }] = await Promise.all([
    getVendorPlan(vendor.vendorId),
    getViewStats(vendor.vendorId),
    db.from("enquiry_rewards").select("inquiry_id", { count: "exact", head: true }).eq("vendor_id", vendor.vendorId).gte("released_at", since),
    db.from("vendor_meetings").select("id", { count: "exact", head: true }).eq("vendor_id", vendor.vendorId).gte("created_at", since),
  ]);
  const max = Math.max(1, ...(stats?.days.map((d) => d.visitors) ?? []));
  const days: ChartDay[] = !stats ? [] : premium ? stats.days.map((d) => ({ ...d, level: (d.visitors / max) * 100 })) : withoutNumbers(stats.days);
  return (
    <div className="space-y-6">
      <PageTitle title="Overview" description={`Your profile over the last ${STATS_DAYS} days.`} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat icon={Eye} label="Visitors" value={premium ? stats?.visitors ?? 0 : <Lock className="my-1 h-6 w-6 text-muted" role="img" aria-label="Hidden on the Free plan" />} hint={premium ? "Each person counted once a day" : "Exact number in Premium"} />
        <Stat icon={Users} label="CXOs who looked" value={stats?.members ?? 0} hint="Signed-in community members" />
        <Stat icon={Inbox} label="Enquiries" value={enquiries ?? 0} hint={<Link href="/vendor-portal/enquiries" className="font-semibold text-brand">View</Link>} />
        <Stat icon={CalendarClock} label="Meeting requests" value={meetings ?? 0} hint={<Link href="/vendor-portal/meetings" className="font-semibold text-brand">View</Link>} />
      </div>
      <Card title="Visitors per day">
        {stats?.visitors ? (
          <>
            <VisitorChart days={days} exact={premium} />
            {!premium && <div className="mt-5"><Locked>You see how visits rise and fall. Premium shows the exact numbers.</Locked></div>}
          </>
        ) : <Empty>Nobody has opened your profile in this period yet. The graph starts with the first visitor.</Empty>}
      </Card>
      <p className="text-xs leading-5 text-muted">We never show who looked at your profile, on any plan. You get a person&apos;s details only when they contact you themselves.</p>
    </div>
  );
}
