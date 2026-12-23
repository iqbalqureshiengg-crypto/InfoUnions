import Link from "next/link";
import QRCode from "qrcode";
import { Card, Empty, PageTitle, Status } from "@/components/account/AccountUI";
import { buttonClasses } from "@/components/ui/Button";
import { siteUrl } from "@/lib/env";
import { requireMember } from "@/lib/member-auth";
import { outcomeText, points } from "@/lib/rewards/config";
import { getMemberEvents } from "@/lib/rewards/member-data";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "My events" };

export default async function MyEvents() {
  const member = await requireMember();
  const all = await getMemberEvents(member);
  const now = new Date().getTime();
  const isOver = (e: { starts_at: string; ends_at: string | null }) => new Date(e.ends_at ?? e.starts_at).getTime() < now;
  const upcoming = all.filter((r) => !isOver(r.event!) && r.status !== "cancelled");
  const past = all.filter((r) => !upcoming.includes(r));
  // The code opens the staff check-in page. It only works for a signed-in team member.
  const codes = await Promise.all(
    upcoming.map((r) => (r.event!.format === "virtual" || r.attendance?.status === "verified" ? null : QRCode.toString(`${siteUrl}/admin/check-in/${r.id}`, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#FFFFFF" } }))),
  );
  return (
    <div className="space-y-6">
      <PageTitle title="My events" description={`Registrations made with ${member.email}${member.personal_email ? ` or ${member.personal_email}` : ""}.`} action={<Link href="/events" className={buttonClasses("dark")}>Find an event</Link>} />
      <Card title="Upcoming">
        {upcoming.length ? (
          <ul className="space-y-4">
            {upcoming.map((r, i) => {
              const e = r.event!;
              return (
                <li key={r.id} className="flex flex-col gap-5 rounded-xl border border-line p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link href={`/events/${e.slug}`} className="font-bold hover:text-brand">{e.title}</Link>
                    <p className="mt-1 text-sm text-muted">{formatDateTime(e.starts_at, e.timezone)}{e.format !== "virtual" && [e.venue, e.city].some(Boolean) ? ` · ${[e.venue, e.city].filter(Boolean).join(", ")}` : ""}</p>
                    <div className="mt-3"><Status value={r.attendance?.status === "verified" ? "verified" : r.status} label={r.attendance?.status === "verified" ? "Checked in" : undefined} /></div>
                    {codes[i] && <p className="mt-3 max-w-sm text-sm text-ink-soft">Show this code at the registration desk to check in.</p>}
                    {e.format === "virtual" && !r.attendance && <p className="mt-3 text-sm text-ink-soft">Attendance is confirmed from the time you spend in the session.</p>}
                  </div>
                  {/* Generated on our server from our own link. */}
                  {codes[i] && <div role="img" aria-label={`Check-in code for ${e.title}`} className="h-40 w-40 shrink-0 rounded-lg border border-line bg-white p-1" dangerouslySetInnerHTML={{ __html: codes[i]! }} />}
                </li>
              );
            })}
          </ul>
        ) : <Empty>You have no upcoming registrations.</Empty>}
      </Card>
      {past.length > 0 && (
        <Card title="Past">
          <ul className="divide-y divide-line">
            {past.map((r) => {
              const a = r.attendance;
              return (
                <li key={r.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                  <div><p className="text-sm font-semibold">{r.event!.title}</p><p className="text-xs text-muted">{formatDateTime(r.event!.starts_at, r.event!.timezone)}</p>{a && !a.transaction && a.outcome && <p className="mt-1 text-xs text-muted">{outcomeText(a.outcome)}</p>}</div>
                  <div className="shrink-0 text-right">
                    <Status value={a?.status ?? r.status} label={{ pending: "Being verified", verified: "Attended", insufficient: "Below minimum time", rejected: "Not confirmed" }[a?.status ?? ""] ?? undefined} />
                    {a?.transaction && <p className="mt-1 font-display text-sm font-bold">+{points(a.transaction.points)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
