import { CopyField } from "@/components/account/CopyField";
import { Card, Empty, PageTitle, Stat, Status } from "@/components/account/AccountUI";
import { siteUrl } from "@/lib/env";
import { requireMember } from "@/lib/member-auth";
import { points } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Referrals" };
const LABEL: Record<string, string> = { registered: "Verification pending", verified: "Verified", flagged: "Under review", rejected: "Not eligible" };

/** "Priya Sharma" → "Priya S." so a referrer recognises the person without seeing their full details. */
const shortName = (n: string) => n.split(/\s+/).map((p, i) => (i === 0 ? p : `${p[0]}.`)).slice(0, 2).join(" ");

export default async function Referrals() {
  const member = await requireMember();
  const [config, { data }] = await Promise.all([
    getRewardsConfig(),
    createServiceClient().from("referrals").select("id, status, created_at, referred:members!referrals_referred_id_fkey(full_name), transaction:reward_transactions(points)").eq("referrer_id", member.id).order("created_at", { ascending: false }).limit(200),
  ]);
  const activity = config?.activities.find((a) => a.key === "referral");
  const verified = (data ?? []).filter((r) => r.status === "verified").length;
  return (
    <div className="space-y-6">
      <PageTitle title="Referrals" description={`Invite IT and cybersecurity professionals you know.${activity?.enabled ? ` You earn ${points(activity.points)} points when someone you invited registers${config?.settings.referral_requires_profile ? ", confirms their work email and completes their profile" : " and confirms their work email"}.` : ""}`} />
      <Card title="Your invitation link">
        <CopyField label="Your invitation link" value={`${siteUrl}/account/register?ref=${member.referral_code}`} />
        <p className="mt-3 text-sm text-muted">Or share your code: <strong className="font-display text-ink">{member.referral_code}</strong></p>
      </Card>
      <div className="grid grid-cols-2 gap-3 sm:gap-4"><Stat label="Joined with your link" value={data?.length ?? 0} /><Stat label="Verified" value={verified} /></div>
      <Card title="Referral activity">
        {data?.length ? (
          <ul className="divide-y divide-line">
            {data.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                <div><p className="text-sm font-semibold">{shortName(r.referred?.full_name ?? "Member")}</p><p className="text-xs text-muted">{formatDate(r.created_at)}</p></div>
                <div className="text-right"><Status value={r.status} label={LABEL[r.status]} />{r.transaction && <p className="mt-1 font-display text-sm font-bold">+{points(r.transaction.points)}</p>}</div>
              </li>
            ))}
          </ul>
        ) : <Empty>People who join with your link will appear here.</Empty>}
      </Card>
    </div>
  );
}
