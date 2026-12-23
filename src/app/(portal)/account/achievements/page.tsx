import { Award, Lock } from "lucide-react";
import { PageTitle, Progress } from "@/components/account/AccountUI";
import { requireMember } from "@/lib/member-auth";
import { BADGE_METRICS, points } from "@/lib/rewards/config";
import { callRewards } from "@/lib/rewards/server";
import { createSessionClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Achievements" };

export default async function Achievements() {
  const member = await requireMember();
  const db = await createSessionClient();
  const [{ data: badges }, { data: mine }] = await Promise.all([
    db.from("reward_badges").select("*").order("sort_order"),
    db.from("member_badges").select("badge_key, awarded_at").eq("member_id", member.id),
  ]);
  const earned = new Map((mine ?? []).map((b) => [b.badge_key, b.awarded_at]));
  const shown = (badges ?? []).filter((b) => b.enabled || earned.has(b.key));
  const metrics = [...new Set(shown.map((b) => b.metric))];
  const values = new Map(await Promise.all(metrics.map(async (m) => {
    const r = await callRewards("rewards_metric", { p_member: member.id, p_metric: m });
    return [m, r.ok ? Number(r.data ?? 0) : 0] as const;
  })));
  return (
    <>
      <PageTitle title="Achievements" description="Recognition for taking part in the community. Badges are yours to keep." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((b) => {
          const at = earned.get(b.key);
          const v = Math.min(values.get(b.metric) ?? 0, b.threshold);
          return (
            <li key={b.key} className={cn("rounded-2xl border p-5", at ? "border-ink bg-ink text-white" : "border-line bg-white")}>
              <span className={cn("flex h-11 w-11 items-center justify-center rounded-full", at ? "bg-brand text-white" : "bg-paper text-muted")}>{at ? <Award className="h-5 w-5" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}</span>
              <h2 className={cn("mt-4 font-bold", at && "text-white")}>{b.name}</h2>
              <p className={cn("mt-1 text-sm leading-6", at ? "text-white/70" : "text-muted")}>{b.description}</p>
              {at ? <p className="mt-4 text-xs font-medium text-white/70">Earned {formatDate(at)}</p> : (
                <div className="mt-4"><Progress percent={(v / b.threshold) * 100} label={`${b.name} progress`} /><p className="mt-2 text-xs text-muted tabular-nums">{points(v)} of {points(b.threshold)} {BADGE_METRICS[b.metric]}</p></div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
