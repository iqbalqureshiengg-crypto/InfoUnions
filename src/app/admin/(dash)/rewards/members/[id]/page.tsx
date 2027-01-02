import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { AdminHeader, Panel, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { DecisionForm, Facts, Figure } from "@/components/admin/RewardsUI";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { Pagination } from "@/components/ui/Pagination";
import { adjustPoints, reverseTransaction, reviewFlag, setMemberStatus, stopContactingMember } from "@/app/admin/actions/rewards";
import { CopyField } from "@/components/account/CopyField";
import { MoveAccountForm } from "@/components/admin/MoveAccountForm";
import { AccessDecision, ChangeDecision, DuplicateNote } from "@/components/admin/MemberReview";
import { actorNames, companyChanges, confirmedByTeamLink, duplicateMatches } from "@/lib/admin/rewards";
import { requireAdminPage } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { confirmLink } from "@/lib/confirm-link";
import { securityAddress } from "@/lib/membership";
import { whatsappHref } from "@/lib/whatsapp";
import { FLAG_KIND, genderLabel, points, signedPoints, TRANSACTION_KIND, verifiedBy } from "@/lib/rewards/config";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, toInt } from "@/lib/utils";

export const metadata = { title: "Member" };
const SIZE = 25;
const CONSENT_SOURCE: Record<string, string> = { sign_up: "at sign-up", account: "in their account", unsubscribe_page: "on the unsubscribe page" };

export default async function MemberAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  const admin = await requireAdminPage("rewards");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const page = Math.max(1, toInt((await searchParams).page, 1));
  const db = await createSessionClient();
  const [{ data: m }, { data: w }, tx, { data: flags }, { data: log }, { data: referredBy }, { count: referrals }, { data: consents }] = await Promise.all([
    db.from("members").select("*").eq("id", id).maybeSingle(),
    db.from("member_wallets").select("*").eq("member_id", id).maybeSingle(),
    db.from("reward_transactions").select("*", { count: "exact" }).eq("member_id", id).order("created_at", { ascending: false }).order("reference", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1),
    db.from("reward_flags").select("*").eq("member_id", id).order("created_at", { ascending: false }),
    db.from("reward_audit_logs").select("*").eq("member_id", id).order("id", { ascending: false }).limit(20),
    db.from("referrals").select("status, referrer:members!referrals_referrer_id_fkey(id, full_name)").eq("referred_id", id).maybeSingle(),
    db.from("referrals").select("id", { count: "exact", head: true }).eq("referrer_id", id),
    db.from("consent_records").select("id, granted, source, notice, created_at, recorded_by").eq("member_id", id).eq("purpose", "marketing").order("created_at", { ascending: false }).limit(10),
  ]);
  if (!m) notFound();
  const [changes, duplicates, teamLinks] = await Promise.all([m.company_confirmed_at ? companyChanges(id) : [], duplicateMatches([id]), confirmedByTeamLink([id])]);
  const waiting = m.status === "pending" || m.status === "rejected";
  const rows = tx.data ?? [];
  const { data: reversals } = rows.length ? await db.from("reward_transactions").select("related_transaction_id").eq("kind", "reversal").in("related_transaction_id", rows.map((r) => r.id)) : { data: [] };
  const reversed = new Set((reversals ?? []).map((r) => r.related_transaction_id));
  const names = await actorNames([...(log ?? []).map((l) => l.actor_id), ...rows.map((r) => r.created_by), ...(consents ?? []).map((c) => c.recorded_by)]);
  const suspended = m.status === "suspended";
  const deleted = m.status === "deleted";
  return (
    <>
      <AdminHeader back={{ href: "/admin/rewards/members", label: "Members" }} title={m.full_name} description={deleted ? `Deleted by the member on ${formatDate(m.deleted_at)}. Only the points history is kept.` : m.email} actions={deleted ? <StatusPill status="archived" label="Deleted" /> : suspended ? <StatusPill status="suspended" /> : waiting && m.email_verified_at ? <StatusPill status={m.status === "pending" ? "new" : "rejected"} label={m.status === "pending" ? "Waiting for approval" : "Declined"} /> : <StatusPill status={m.email_verified_at ? "approved" : "draft"} label={m.email_verified_at ? "Active" : "Email not confirmed"} />} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Figure label="Available" value={points(w?.available)} />
        <Figure label="Earned" value={points(w?.earned)} />
        <Figure label="Redeemed or on hold" value={points(w?.redeemed)} />
        <Figure label="Reversed or deducted" value={points((w?.reversed ?? 0) + (w?.deducted ?? 0))} hint={w?.expired ? `${points(w.expired)} expired` : undefined} />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          {waiting && m.email_verified_at && <Panel title="Request to join without an official email"><AccessDecision member={m} matches={duplicates.get(id)} /></Panel>}
          {!m.email_verified_at && (m.status === "active" || m.status === "pending") && <Panel title="They haven't confirmed their email"><ConfirmInvite member={m} staffId={admin.id} /></Panel>}
          {changes.filter((c) => c.status === "review").map((c) => <Panel key={c.id} title="Change of company to check"><ChangeDecision change={c} /></Panel>)}
          {flags?.filter((f) => f.status === "open").map((f) => (
            <Panel key={f.id} title={`To review: ${FLAG_KIND[f.kind] ?? f.kind}`}>
              <p className="text-xs text-muted">{formatDateTime(f.created_at)}</p>
              {f.kind === "duplicate" && <DuplicateNote matches={duplicates.get(id)} />}
              <DecisionForm action={reviewFlag.bind(null, f.id)} yes={f.kind === "duplicate" ? "Same person" : "Misuse"} no={f.kind === "duplicate" ? "Different people" : "Nothing wrong"} noteLabel="What you found" />
            </Panel>
          ))}
          <Table head={["Reference", "Date", "Description", "Points", ""]} empty={!rows.length}>
            {rows.map((t) => (
              <tr key={t.id}>
                <Td className="whitespace-nowrap text-xs">{t.reference}<br /><span className="text-muted">{TRANSACTION_KIND[t.kind]}</span></Td>
                <Td className="whitespace-nowrap text-xs">{formatDateTime(t.created_at)}</Td>
                <Td className="text-sm">{t.description}{t.created_by && <span className="block text-xs text-muted">by {names.get(t.created_by) ?? "team member"}</span>}</Td>
                <Td className="font-semibold tabular-nums">{signedPoints(t.points)}</Td>
                <Td className="w-44">
                  {reversed.has(t.id) ? <span className="text-xs text-muted">Reversed</span> : !deleted && t.points > 0 && ["earn", "adjustment"].includes(t.kind) && (
                    <details><summary className="cursor-pointer text-xs font-semibold text-brand">Reverse</summary>
                      <ActionForm action={reverseTransaction.bind(null, t.id)} spamProtection={false} className="mt-2 space-y-2"><TextAreaField name="reason" label="Reason" required rows={2} /><SubmitButton variant="dark" className="px-3! py-1.5!">Reverse points</SubmitButton></ActionForm>
                    </details>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
          <Pagination page={page} totalPages={Math.max(1, Math.ceil((tx.count ?? 0) / SIZE))} basePath={`/admin/rewards/members/${id}`} params={{}} />
        </div>
        <div className="space-y-6">
          {!deleted && <Panel title="Profile">
            <Facts rows={[["Verified by", m.email_verified_at ? verifiedBy(m, teamLinks.has(id)) : null], ["Personal email", m.personal_email ?? (m.company_confirmed_at && !m.approved_at ? "Not added" : null)], ["Phone", m.phone], ["Company", m.company], ["Designation", m.designation], ["Role", m.leadership_role], ["Industry", m.industry], ["City", m.city], ["Gender", genderLabel(m.gender)], ["LinkedIn", m.linkedin_url && <a href={m.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-brand">Open</a>], ["Joined", formatDate(m.created_at)], ["Company last confirmed", m.company_confirmed_at && formatDate(m.company_confirmed_at)], ["Earlier companies", changes.filter((c) => c.status === "done" && c.previous_company && c.previous_company !== c.company).map((c) => `${c.previous_company} (until ${formatDate(c.decided_at)})`).join(", ")], ["Referred by", referredBy?.referrer ? `${referredBy.referrer.full_name} (${referredBy.status})` : null], ["People referred", referrals ? String(referrals) : null]]} />
          </Panel>}
          <Panel title="Permission to contact">
            {!deleted && <p className="text-sm">{m.marketing_consent === null ? <><strong>Not asked yet.</strong> They see the question when they next sign in. Don&apos;t contact them about events or offers until they say yes.</> : m.marketing_consent ? <><strong>Yes.</strong> You may contact them about events, community activities, offers and vendor services.{!m.email_verified_at && " Wait until they confirm their email address."}</> : <><strong>No.</strong> Only send messages they need, such as about an event they registered for.</>}</p>}
            {Boolean(consents?.length) && (
              <ul className="mt-3 space-y-2 border-t border-line pt-3 text-xs text-muted">
                {consents!.map((c) => <li key={c.id}><details><summary className="cursor-pointer">{c.granted ? "Yes" : "No"} · {formatDateTime(c.created_at)} · {c.recorded_by ? `recorded by ${names.get(c.recorded_by) ?? "team member"}` : (CONSENT_SOURCE[c.source] ?? c.source)}</summary><p className="mt-1">{c.notice}</p></details></li>)}
              </ul>
            )}
            {!deleted && m.marketing_consent && (
              <details className="mt-3 border-t border-line pt-3"><summary className="cursor-pointer text-xs font-semibold text-brand">They asked us to stop</summary>
                <ActionForm action={stopContactingMember.bind(null, id)} spamProtection={false} className="mt-3 space-y-3"><TextAreaField name="reason" label="How and when they asked" required rows={2} /><SubmitButton variant="dark">Stop contacting</SubmitButton></ActionForm>
              </details>
            )}
          </Panel>
          {m.status === "active" && m.email_verified_at && m.company_confirmed_at && m.id !== admin.id && <Panel title="They can't get into their account">
            <p className="text-sm leading-6 text-muted">For someone who left their company, can&apos;t open {securityAddress(m)} any more and forgot their password. We email a link to their new address. They choose a password and keep their points and history.</p>
            <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-brand">Move to a new email</summary>
              <p className="my-4 rounded-lg border border-brand/30 bg-brand-tint px-4 py-3 text-sm leading-6"><strong>First make sure it is really them.</strong> {m.phone ? <>Call {m.phone}, the number on their account.</> : "There is no phone number on their account, so check in another way you trust."} Don&apos;t rely on the message or number that contacted you, because whoever opens the link gets the account.</p>
              <MoveAccountForm memberId={id} designation={m.designation} personalOnly={Boolean(m.personal_email || m.approved_at)} />
            </details>
          </Panel>}
          {!deleted && !waiting && <Panel title="Adjust points">
            <ActionForm action={adjustPoints.bind(null, id, randomUUID())} spamProtection={false} className="space-y-3">
              <TextField name="points" label="Points" required placeholder="500 or -500" inputMode="text" />
              <TextAreaField name="reason" label="Reason" required rows={2} hint="The member sees this in their history." />
              <SubmitButton variant="dark">Adjust balance</SubmitButton>
            </ActionForm>
          </Panel>}
          {!deleted && !waiting && <Panel title={suspended ? "Reactivate account" : "Suspend account"}>
            <p className="mb-3 text-sm text-muted">{suspended ? "The member can earn and redeem again." : "The member can sign in and see their history, but can't earn or redeem."}</p>
            <ActionForm key={m.status} action={setMemberStatus.bind(null, id, suspended ? "active" : "suspended")} spamProtection={false} className="space-y-3"><TextAreaField name="reason" label="Reason" required rows={2} /><SubmitButton variant="dark">{suspended ? "Reactivate" : "Suspend"}</SubmitButton></ActionForm>
          </Panel>}
          <Panel title="Recent log">
            <ul className="space-y-3 text-sm">
              {(log ?? []).map((l) => <li key={l.id}><p>{l.action.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}{l.reason && <span className="text-muted">: {l.reason}</span>}</p><p className="text-xs text-muted">{names.get(l.actor_id ?? "") ?? l.actor_type} · {formatDateTime(l.created_at)}</p></li>)}
              {!log?.length && <li className="text-muted">Nothing yet.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

function ConfirmInvite({ member: m, staffId }: { member: { id: string; full_name: string; email: string; phone: string | null; status: string }; staffId: string }) {
  const link = confirmLink(m, { staffId });
  const text = `Hello ${m.full_name}, thank you for joining ${BRAND.name}! Our email may not have reached your inbox, so here is your personal link. Open it and choose a password${m.status === "pending" ? " to send your request to our team" : " to start using your account"}: ${link}`;
  return (
    <>
      <p className="text-sm text-muted">If our email didn&apos;t reach them, send the link yourself. They choose a password and the account opens{m.status === "pending" && " once you approve it"}. Only send it if you know this is {m.full_name}&apos;s number, because whoever opens the link gets the account for {m.email}. It works for 7 days, once.</p>
      <div className="mt-3 grid gap-3 md:grid-cols-[auto_1fr]">
        {m.phone && <a href={whatsappHref(m.phone, text)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-white">Send on WhatsApp</a>}
        <CopyField value={link} label={`Confirm link for ${m.full_name}`} />
      </div>
    </>
  );
}
