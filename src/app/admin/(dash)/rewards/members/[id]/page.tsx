import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { AdminHeader, Panel, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { DecisionForm, Facts, Figure } from "@/components/admin/RewardsUI";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { Pagination } from "@/components/ui/Pagination";
import { adjustPoints, reverseTransaction, reviewFlag, setMemberStatus } from "@/app/admin/actions/rewards";
import { actorNames } from "@/lib/admin/rewards";
import { requireAdminPage } from "@/lib/auth";
import { FLAG_KIND, points, signedPoints, TRANSACTION_KIND } from "@/lib/rewards/config";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, toInt } from "@/lib/utils";

export const metadata = { title: "Member" };
const SIZE = 25;

export default async function MemberAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  await requireAdminPage("rewards");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const page = Math.max(1, toInt((await searchParams).page, 1));
  const db = await createSessionClient();
  const [{ data: m }, { data: w }, tx, { data: flags }, { data: log }, { data: referredBy }, { count: referrals }] = await Promise.all([
    db.from("members").select("*").eq("id", id).maybeSingle(),
    db.from("member_wallets").select("*").eq("member_id", id).maybeSingle(),
    db.from("reward_transactions").select("*", { count: "exact" }).eq("member_id", id).order("created_at", { ascending: false }).order("reference", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1),
    db.from("reward_flags").select("*").eq("member_id", id).order("created_at", { ascending: false }),
    db.from("reward_audit_logs").select("*").eq("member_id", id).order("id", { ascending: false }).limit(20),
    db.from("referrals").select("status, referrer:members!referrals_referrer_id_fkey(id, full_name)").eq("referred_id", id).maybeSingle(),
    db.from("referrals").select("id", { count: "exact", head: true }).eq("referrer_id", id),
  ]);
  if (!m) notFound();
  const rows = tx.data ?? [];
  const { data: reversals } = rows.length ? await db.from("reward_transactions").select("related_transaction_id").eq("kind", "reversal").in("related_transaction_id", rows.map((r) => r.id)) : { data: [] };
  const reversed = new Set((reversals ?? []).map((r) => r.related_transaction_id));
  const names = await actorNames([...(log ?? []).map((l) => l.actor_id), ...rows.map((r) => r.created_by)]);
  const suspended = m.status === "suspended";
  return (
    <>
      <AdminHeader back={{ href: "/admin/rewards/members", label: "Members" }} title={m.full_name} description={m.email} actions={suspended ? <StatusPill status="suspended" /> : <StatusPill status={m.email_verified_at ? "approved" : "draft"} label={m.email_verified_at ? "Active" : "Email not confirmed"} />} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Figure label="Available" value={points(w?.available)} />
        <Figure label="Earned" value={points(w?.earned)} />
        <Figure label="Redeemed or on hold" value={points(w?.redeemed)} />
        <Figure label="Reversed or deducted" value={points((w?.reversed ?? 0) + (w?.deducted ?? 0))} hint={w?.expired ? `${points(w.expired)} expired` : undefined} />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          {flags?.filter((f) => f.status === "open").map((f) => (
            <Panel key={f.id} title={`To review: ${FLAG_KIND[f.kind] ?? f.kind}`}>
              <p className="text-xs text-muted">{formatDateTime(f.created_at)}</p>
              <DecisionForm action={reviewFlag.bind(null, f.id)} yes="Misuse" no="Nothing wrong" noteLabel="What you found" />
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
                  {reversed.has(t.id) ? <span className="text-xs text-muted">Reversed</span> : t.points > 0 && ["earn", "adjustment"].includes(t.kind) && (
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
          <Panel title="Profile">
            <Facts rows={[["Phone", m.phone], ["Company", m.company], ["Designation", m.designation], ["Role", m.leadership_role], ["Industry", m.industry], ["City", m.city], ["LinkedIn", m.linkedin_url && <a href={m.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-brand">Open</a>], ["Joined", formatDate(m.created_at)], ["Referred by", referredBy?.referrer ? `${referredBy.referrer.full_name} (${referredBy.status})` : null], ["People referred", referrals ? String(referrals) : null]]} />
          </Panel>
          <Panel title="Adjust points">
            <ActionForm action={adjustPoints.bind(null, id, randomUUID())} spamProtection={false} className="space-y-3">
              <TextField name="points" label="Points" required placeholder="500 or -500" inputMode="text" />
              <TextAreaField name="reason" label="Reason" required rows={2} hint="The member sees this in their history." />
              <SubmitButton variant="dark">Adjust balance</SubmitButton>
            </ActionForm>
          </Panel>
          <Panel title={suspended ? "Reactivate account" : "Suspend account"}>
            <p className="mb-3 text-sm text-muted">{suspended ? "The member can earn and redeem again." : "The member can sign in and see their history, but can't earn or redeem."}</p>
            <ActionForm key={m.status} action={setMemberStatus.bind(null, id, suspended ? "active" : "suspended")} spamProtection={false} className="space-y-3"><TextAreaField name="reason" label="Reason" required rows={2} /><SubmitButton variant="dark">{suspended ? "Reactivate" : "Suspend"}</SubmitButton></ActionForm>
          </Panel>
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
