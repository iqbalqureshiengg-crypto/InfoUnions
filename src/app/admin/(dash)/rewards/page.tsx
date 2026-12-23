import { Download } from "lucide-react";
import { AdminHeader, ConfigWarning, FilterBar, filterInput, Panel, Table, Td } from "@/components/admin/AdminUI";
import { Figure } from "@/components/admin/RewardsUI";
import { getReport, reportRange } from "@/lib/admin/rewards";
import { requireAdminPage } from "@/lib/auth";
import { BRAND } from "@/lib/constants";
import { points, REDEMPTION_STATUS, REWARDS, rupees } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Rewards" };
const EXPORTS = [["transactions", "Points ledger"], ["activities", "By activity"], ["months", "By month"], ["redemptions", "Redemptions"], ["enquiries", "Enquiries"], ["meetings", "Meetings"], ["attendance", "Attendance"], ["campaigns", "Sponsorship"], ["members", "Members"], ["contact-list", "People who agreed to be contacted"]] as const;
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

export default async function RewardsOverview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("rewards");
  const sp = await searchParams;
  const range = reportRange(firstParam(sp.from), firstParam(sp.to));
  const [config, r] = await Promise.all([getRewardsConfig(), getReport(range)]);
  if (!config || !r) {
    return <><AdminHeader title={REWARDS.programme} /><ConfigWarning>The rewards tables aren&apos;t in the database yet, or SUPABASE_SECRET_KEY is missing. Run the two rewards migrations described in docs/REWARDS.md, then reload this page.</ConfigWarning></>;
  }
  const rateFinal = config.options.filter((o) => o.enabled).every((o) => o.rate_is_final);
  const owed = r.outstanding_points + r.held_points;
  const peak = Math.max(1, ...r.by_month.flatMap((m) => [m.issued, m.redeemed]));
  const a = r.activity;
  return (
    <>
      <AdminHeader title={REWARDS.programme} description={config.settings.programme_enabled ? `The programme is on. Redemptions are ${config.settings.redemptions_open ? "open" : "closed"}.` : "The programme is off: visitors don't see it and nothing earns points. Switch it on in Rules & Settings."} />
      {r.reconciliation_errors > 0 && <ConfigWarning><strong>{r.reconciliation_errors} balance{r.reconciliation_errors === 1 ? " doesn't" : "s don't"} match the points ledger.</strong> Stop redemptions and ask your developer to check.</ConfigWarning>}
      <FilterBar action="/admin/rewards">
        <label className="text-xs font-semibold text-muted">From<br /><input type="date" name="from" defaultValue={range.from} className={filterInput} /></label>
        <label className="text-xs font-semibold text-muted">To<br /><input type="date" name="to" defaultValue={range.to} className={filterInput} /></label>
      </FilterBar>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Figure label="Points issued" value={points(r.issued)} hint={`${points(r.reversed)} reversed, ${points(r.expired)} expired`} />
        <Figure label="Points redeemed" value={points(r.redeemed_completed)} hint={`Completed requests, ${rupees(r.redeemed_value)}`} />
        <Figure label="Members who earned" value={points(r.active_members)} hint={`of ${points(r.total_members)} members`} />
        <Figure label="Outstanding today" value={points(owed)} hint={`${points(r.held_points)} on hold. ${points(r.eligible_members)} ${r.eligible_members === 1 ? "member" : "members"} can redeem.`} />
      </div>
      <p className="mt-3 text-sm text-muted">
        If every outstanding point were redeemed at the highest rate set ({rupees(r.max_rate)} each), it would cost <strong className="text-ink">{rupees(owed * r.max_rate)}</strong>.
        {!rateFinal && " The rate is still a placeholder, so treat this as an illustration. Your accountant should confirm how to record it."}
      </p>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Issued and redeemed by month">
          {r.by_month.length ? (
            <>
              <div className="mb-4 flex gap-5 text-xs text-muted"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-ink" />Issued</span><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-brand" />Redeemed or on hold</span></div>
              <ul className="space-y-4">
                {r.by_month.map((m) => (
                  <li key={m.month} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 text-xs">
                    <span className="text-muted">{monthName(m.month)}</span>
                    <span className="space-y-1">
                      {([["bg-ink", m.issued], ["bg-brand", Math.max(0, m.redeemed)]] as const).map(([c, v]) => (
                        <span key={c} className="flex items-center gap-2"><span className={`block h-3 rounded-r-sm ${c}`} style={{ width: `${(v / peak) * 75}%`, minWidth: v ? 2 : 0 }} /><span className="tabular-nums">{points(v)}</span></span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="text-sm text-muted">No points in this period.</p>}
        </Panel>
        <Panel title="Participation">
          <dl className="divide-y divide-line text-sm">
            {([["Events attended", a.attendance_verified, null], ["Company searches", a.searches, `${points(a.searches_rewarded)} earned points`], ["Vendor enquiries", a.enquiries, `${points(a.enquiries_valid)} validated`], ["Vendor meetings", a.meetings, `${points(a.meetings_verified)} verified`], ["Quizzes taken", a.quiz_attempts, null], ["Verified referrals", a.referrals_verified, null]] as const).map(([k, v, h]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0"><dt>{k}{h && <span className="block text-xs text-muted">{h}</span>}</dt><dd className="font-display font-bold tabular-nums">{points(v)}</dd></div>
            ))}
          </dl>
        </Panel>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">Points by activity</h2>
      <Table head={["Activity", "Times awarded", "Members", "Points, after reversals"]}>
        {r.by_activity.map((x) => <tr key={x.key}><Td className="font-medium">{x.label}</Td><Td className="tabular-nums">{points(x.awards)}</Td><Td className="tabular-nums">{points(x.members)}</Td><Td className="font-semibold tabular-nums">{points(x.points)}</Td></tr>)}
      </Table>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Who funds the points">
          {r.by_funding.length ? <ul className="divide-y divide-line text-sm">{r.by_funding.map((x) => <li key={`${x.source}${x.sponsor}`} className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0"><span>{x.sponsor ?? BRAND.name}{x.sponsor && <span className="text-muted"> (sponsor)</span>}</span><span className="font-semibold tabular-nums">{points(x.points)}</span></li>)}</ul> : <p className="text-sm text-muted">No points in this period.</p>}
        </Panel>
        <Panel title="Redemption requests">
          {r.redemptions.length ? <ul className="divide-y divide-line text-sm">{r.redemptions.map((x) => <li key={`${x.label}${x.status}`} className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0"><span>{x.label} <span className="text-muted">{REDEMPTION_STATUS[x.status]?.toLowerCase()}</span></span><span className="tabular-nums">{x.requests} · <strong>{points(x.points)}</strong></span></li>)}</ul> : <p className="text-sm text-muted">No requests in this period.</p>}
        </Panel>
      </div>

      <Panel title="Export for Excel" className="mt-6">
        <p className="mb-4 text-sm text-muted">CSV files for the dates above. They open in Excel and Google Sheets.</p>
        <div className="flex flex-wrap gap-2">
          {EXPORTS.map(([k, l]) => <a key={k} href={`/api/admin/rewards/export/${k}?from=${range.from}&to=${range.to}`} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold hover:border-ink"><Download className="h-4 w-4" /> {l}</a>)}
        </div>
      </Panel>
    </>
  );
}
