import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Empty, PageTitle } from "@/components/account/AccountUI";
import { PointsAmount } from "@/components/rewards/InfoPoints";
import { requireMember } from "@/lib/member-auth";
import { points } from "@/lib/rewards/config";
import { callRewards, getRewardsConfig } from "@/lib/rewards/server";
import { cn } from "@/lib/utils";

export const metadata = { title: "Leaderboard" };
const VISIBILITY = { named: "Your name, designation and company are shown.", anonymous: "You're listed without your name or company.", hidden: "You're not listed." };

export default async function Leaderboard({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const member = await requireMember();
  const config = await getRewardsConfig();
  if (!config?.settings.leaderboard_enabled) notFound();
  const previous = (await searchParams).month === "previous";
  const ist = new Date(new Date().getTime() + 5.5 * 3600_000);
  const month = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() - (previous ? 1 : 0), 1));
  const res = await callRewards("rewards_leaderboard", { p_month: month.toISOString().slice(0, 10), p_limit: 25 });
  const rows = res.ok ? res.data : [];
  return (
    <div className="space-y-6">
      <PageTitle title="Leaderboard" description="Points earned during the month, by members who take part." />
      <div className="inline-flex rounded-lg border border-line bg-white p-1">
        {[["This month", "/account/leaderboard", !previous], ["Last month", "/account/leaderboard?month=previous", previous]].map(([l, h, on]) => (
          <Link key={String(h)} href={String(h)} aria-current={on ? "page" : undefined} className={cn("flex min-h-10 items-center rounded-md px-4 text-sm font-semibold", on ? "bg-ink text-white" : "text-stone")}>{l}</Link>
        ))}
      </div>
      <Card title={month.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}>
        {rows.length ? (
          <ol className="-mx-2 space-y-1">
            {rows.map((r) => {
              const me = r.member_id === member.id;
              return (
                <li key={r.member_id} className={cn("flex items-center gap-4 rounded-lg px-3 py-3", me && "bg-paper")}>
                  <span className={cn("w-8 shrink-0 text-center font-display text-lg font-bold tabular-nums", r.rank <= 3 ? "text-brand" : "text-muted")}>{r.rank}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.name ?? "Community member"}{me && " (you)"}</span>{(r.designation || r.company) && <span className="block truncate text-xs text-muted">{[r.designation, r.company].filter(Boolean).join(", ")}</span>}</span>
                  <PointsAmount coin="h-5 w-5">{points(r.points)}</PointsAmount>
                </li>
              );
            })}
          </ol>
        ) : <Empty>No points earned in this month yet.</Empty>}
      </Card>
      <p className="text-sm text-muted">{VISIBILITY[member.leaderboard_visibility as keyof typeof VISIBILITY]} <Link href="/account/profile#privacy" className="font-semibold text-brand">Change this</Link></p>
    </div>
  );
}
