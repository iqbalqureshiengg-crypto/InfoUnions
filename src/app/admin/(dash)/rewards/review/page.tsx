import Link from "next/link";
import { AdminHeader, Panel, StatusPill } from "@/components/admin/AdminUI";
import { ActionButton, DecisionForm, Facts } from "@/components/admin/RewardsUI";
import { decideAttendance, resolveEnquiry, resolveMeeting, reviewFlag, reviewReferral } from "@/app/admin/actions/rewards";
import { canAccess, requireAdminPage } from "@/lib/auth";
import { AccessDecision, ChangeDecision, DuplicateNote } from "@/components/admin/MemberReview";
import { companyChanges, duplicateMatches } from "@/lib/admin/rewards";
import { continuityReady, FLAG_KIND } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Reviews & disputes" };
const yn = (v: boolean | null) => (v === null ? "No answer" : v ? "Yes" : "No");

export default async function Review() {
  const admin = await requireAdminPage("rewards_review");
  const full = canAccess(admin.role, "rewards");
  const db = await createSessionClient();
  const config = await getRewardsConfig();
  const days = config?.settings.enquiry_review_days ?? 7;
  const overdue = new Date(new Date().getTime() - days * 86400_000).toISOString();
  const none = Promise.resolve({ data: null });
  const enquiry = "inquiry_id, status, released_at, rejection_reason, dispute_reason, disputed_at, member:members(id, full_name, company), vendor:vendors(name), inquiry:vendor_inquiries(reference, solution_required, requirement)" as const;
  const [disputed, late, meetings, attendance, referrals, flags, access, moves] = await Promise.all([
    db.from("enquiry_rewards").select(enquiry).eq("status", "disputed").order("disputed_at"),
    db.from("enquiry_rewards").select(enquiry).eq("status", "under_review").lt("released_at", overdue).order("released_at").limit(50),
    db.from("vendor_meetings").select("id, reference, topic, scheduled_at, member_completed, member_note, vendor_completed, vendor_note, member:members(id, full_name, company), vendor:vendors(name)").eq("status", "disputed").order("updated_at"),
    db.from("event_attendance").select("id, mode, minutes_attended, recorded_at, event:events(id, title), registration:event_registrations(full_name, company)").eq("status", "pending").order("recorded_at").limit(100),
    full ? db.from("referrals").select("id, created_at, outcome, referrer:members!referrals_referrer_id_fkey(id, full_name, company), referred:members!referrals_referred_id_fkey(id, full_name, email, company)").eq("status", "flagged").order("created_at") : none,
    full ? db.from("reward_flags").select("id, kind, created_at, member:members(id, full_name, company)").eq("status", "open").neq("kind", "referral").order("created_at").limit(100) : none,
    full ? db.from("members").select("id, full_name, email, phone, company, designation, linkedin_url, status, created_at").eq("status", "pending").not("email_verified_at", "is", null).order("created_at").limit(100) : none,
    full && continuityReady(config?.settings) ? companyChanges().then((data) => ({ data })) : none,
  ]);
  const duplicates = await duplicateMatches([...(access.data ?? []).map((m) => m.id), ...(flags.data ?? []).filter((f) => f.kind === "duplicate").map((f) => f.member?.id ?? "")].filter(Boolean));
  // Shown with the person's request instead of a second time under unusual activity.
  const requests = new Set((access.data ?? []).map((m) => m.id));
  const unusual = (flags.data ?? []).filter((f) => !(f.kind === "duplicate" && f.member && requests.has(f.member.id)));
  const person = (m: { id: string; full_name: string } | null) => (m ? full ? <Link href={`/admin/rewards/members/${m.id}`} className="font-semibold text-brand hover:underline">{m.full_name}</Link> : <strong>{m.full_name}</strong> : "Deleted");
  const total = [disputed, late, meetings, attendance, referrals, access, moves].reduce((n, r) => n + (r.data?.length ?? 0), unusual.length);
  return (
    <>
      <AdminHeader title="Reviews & disputes" description={total ? `${total} waiting. Your note is kept in the activity log.` : "Nothing is waiting for a decision."} />
      <div className="space-y-6">
        {!!access.data?.length && (
          <Panel title="Requests to join without an official email">
            <ul className="divide-y divide-line">
              {access.data.map((m) => <li key={m.id} className="py-5 first:pt-0 last:pb-0"><p className="mb-3 text-sm">{person(m)} · {formatDate(m.created_at)}</p><AccessDecision member={m} matches={duplicates.get(m.id)} /></li>)}
            </ul>
          </Panel>
        )}
        {!!moves.data?.length && (
          <Panel title="Changes of company to check">
            <ul className="divide-y divide-line">
              {moves.data.map((c) => <li key={c.id} className="py-5 first:pt-0 last:pb-0"><p className="mb-3 text-sm">{person(c.member)} · {formatDate(c.created_at)}</p><ChangeDecision change={c} /></li>)}
            </ul>
          </Panel>
        )}
        {[{ rows: disputed.data, title: "Disputed enquiries" }, { rows: late.data, title: `Enquiries the vendor hasn't answered in ${days} days` }].map(({ rows, title }) => rows?.length ? (
          <Panel key={title} title={title}>
            <ul className="divide-y divide-line">
              {rows.map((e) => (
                <li key={e.inquiry_id} className="py-5 first:pt-0 last:pb-0">
                  <p className="text-sm">{person(e.member)} to <strong>{e.vendor?.name}</strong> · <Link href={`/admin/inquiries/${e.inquiry_id}`} className="text-brand hover:underline">{e.inquiry?.reference}</Link></p>
                  <p className="mt-1 text-sm text-muted">{e.inquiry?.solution_required}: {e.inquiry?.requirement.slice(0, 300)}</p>
                  {e.rejection_reason && <p className="mt-3 text-sm"><strong>Vendor:</strong> {e.rejection_reason}</p>}
                  {e.dispute_reason && <p className="mt-1 text-sm"><strong>Member:</strong> {e.dispute_reason}</p>}
                  <DecisionForm action={resolveEnquiry.bind(null, e.inquiry_id)} yes="Genuine enquiry" no="Not valid" noteLabel="Reason" noteHint="The member and the vendor see this." />
                </li>
              ))}
            </ul>
          </Panel>
        ) : null)}
        {!!meetings.data?.length && (
          <Panel title="Disputed meetings">
            <ul className="divide-y divide-line">
              {meetings.data.map((m) => (
                <li key={m.id} className="py-5 first:pt-0 last:pb-0">
                  <p className="text-sm">{person(m.member)} and <strong>{m.vendor?.name}</strong> · {m.reference}</p>
                  <p className="mb-3 mt-1 text-sm text-muted">{m.topic}, {formatDateTime(m.scheduled_at)}</p>
                  <Facts rows={[["Member says it happened", `${yn(m.member_completed)}${m.member_note ? `: ${m.member_note}` : ""}`], ["Vendor says it happened", `${yn(m.vendor_completed)}${m.vendor_note ? `: ${m.vendor_note}` : ""}`]]} />
                  <DecisionForm action={resolveMeeting.bind(null, m.id)} yes="It took place" no="It didn't" noteHint="The member and the vendor see this." />
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {!!attendance.data?.length && (
          <Panel title="Event attendance to approve">
            <ul className="divide-y divide-line">
              {attendance.data.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="text-sm"><p><strong>{a.registration?.full_name}</strong>, {a.registration?.company}</p><p className="text-muted">{a.event?.title} · {a.mode === "virtual" ? `virtual, ${a.minutes_attended ?? "unknown"} minutes` : "in person"} · {formatDate(a.recorded_at)}</p></div>
                  <div className="flex gap-2"><ActionButton action={decideAttendance.bind(null, a.id, true)}>Approve</ActionButton><ActionButton action={decideAttendance.bind(null, a.id, false)}>Reject</ActionButton></div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {!!referrals.data?.length && (
          <Panel title="Referrals to check">
            <p className="mb-4 text-sm text-muted">These accounts share a network or other details, which can be colleagues in one office or one person with two accounts.</p>
            <ul className="divide-y divide-line">
              {referrals.data.map((r) => (
                <li key={r.id} className="py-5 first:pt-0 last:pb-0"><p className="text-sm">{person(r.referrer)} ({r.referrer?.company}) invited {person(r.referred)} ({r.referred?.email}) on {formatDate(r.created_at)}</p><p className="mt-1 text-sm text-muted">Noticed: {(r.outcome ?? "").replace(/,/g, ", ").replace(/_/g, " ")}</p><DecisionForm action={reviewReferral.bind(null, r.id)} yes="Genuine referral" no="Not genuine" /></li>
              ))}
            </ul>
          </Panel>
        )}
        {!!unusual.length && (
          <Panel title="Unusual activity">
            <ul className="divide-y divide-line">
              {unusual.map((f) => (
                <li key={f.id} className="py-5 first:pt-0 last:pb-0"><p className="flex flex-wrap items-center gap-2 text-sm">{person(f.member)} <StatusPill status="under_review" label={(FLAG_KIND[f.kind] ?? f.kind).replace(/^\w/, (c) => c.toUpperCase())} /> <span className="text-xs text-muted">{formatDateTime(f.created_at)}</span></p>{f.kind === "duplicate" && f.member && <DuplicateNote matches={duplicates.get(f.member.id)} />}<DecisionForm action={reviewFlag.bind(null, f.id)} yes={f.kind === "duplicate" ? "Same person" : "Misuse"} no={f.kind === "duplicate" ? "Different people" : "Nothing wrong"} noteLabel="What you found" /></li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </>
  );
}
