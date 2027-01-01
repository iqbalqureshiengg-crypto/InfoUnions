import Link from "next/link";
import { AdminHeader, StatusPill } from "@/components/admin/AdminUI";
import { CopyField } from "@/components/account/CopyField";
import { inviteLink, whatsappInvite } from "@/lib/application-invite";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { cn, formatDateTime } from "@/lib/utils";
import { updateCommunityApplication } from "@/app/admin/actions/audience";

export const metadata = { title: "Community applications" };

/** Which applicants already have a member account. Matched by address, or by phone for people who joined with another address. */
async function findAccounts(applications: Array<{ id: string; email: string; phone: string | null }>) {
  const out = new Map<string, "active" | "waiting" | "unconfirmed">();
  if (!applications.length || !isServiceRoleConfigured()) return out;
  const { data } = await createServiceClient().from("members").select("email, personal_email, phone, status, email_verified_at").neq("status", "deleted").limit(10000);
  const phoneKey = (v: string | null) => (v ?? "").replace(/\D/g, "").slice(-10);
  for (const a of applications) {
    const email = a.email.toLowerCase();
    const phone = phoneKey(a.phone);
    const mine = (data ?? []).filter((m) => m.email === email || m.personal_email === email || (phone.length === 10 && phoneKey(m.phone) === phone));
    const confirmed = mine.filter((m) => m.email_verified_at);
    if (confirmed.length) out.set(a.id, confirmed.some((m) => m.status !== "pending") ? "active" : "waiting");
    else if (mine.length) out.set(a.id, "unconfirmed");
  }
  return out;
}

const ACCOUNT = { active: "Has a member account", waiting: "Waiting for approval under Reviews & Disputes", unconfirmed: "Signed up, but hasn't confirmed the email yet", none: "No member account yet" };

export default async function CommunityAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminPage("community");
  const { status = "all" } = await searchParams;
  const db = await createSessionClient();
  let q = db.from("community_applications").select("*").order("created_at", { ascending: false }).limit(300);
  if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  const accounts = await findAccounts(data ?? []);
  return (
    <>
      <AdminHeader title="Community applications" description="Sent through the old community form. New people now create a member account and appear under Members. Approve someone, then send them their personal link: it opens the sign-up form with their details filled in." />
      <div className="mb-5 inline-flex flex-wrap rounded-lg border border-line bg-white p-1">
        {["all", "new", "reviewing", "approved", "declined"].map((s) => (
          <Link key={s} href={`/admin/community?status=${s}`} className={cn("rounded-md px-4 py-1.5 text-sm font-semibold capitalize", status === s ? "bg-ink text-white" : "text-stone")}>{s}</Link>
        ))}
      </div>
      <div className="space-y-3">
        {!data?.length && <p className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">No applications.</p>}
        {(data ?? []).map((a) => (
          <details key={a.id} className="rounded-xl border border-line bg-white">
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <p className="font-semibold">{a.full_name} <span className="font-normal text-muted">· {a.designation}, {a.company}</span></p>
                <p className="text-xs text-muted">{a.leadership_role} · {a.city ?? "—"} · {formatDateTime(a.created_at)}</p>
                <p className="mt-1 text-xs font-semibold text-ink-soft">{ACCOUNT[accounts.get(a.id) ?? "none"]}</p>
              </div>
              <StatusPill status={a.status} />
            </summary>
            <div className="grid gap-6 border-t border-line p-5 md:grid-cols-2">
              <dl className="space-y-2 text-sm">
                <div><dt className="text-xs text-muted">Email</dt><dd>{a.email}</dd></div>
                <div><dt className="text-xs text-muted">Phone</dt><dd>{a.phone ?? "—"}</dd></div>
                <div><dt className="text-xs text-muted">LinkedIn</dt><dd>{a.linkedin_url ? <a href={a.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-brand">{a.linkedin_url}</a> : "—"}</dd></div>
                <div><dt className="text-xs text-muted">Interests</dt><dd>{a.interests?.join(", ") || "—"}</dd></div>
                <div><dt className="text-xs text-muted">Message</dt><dd className="whitespace-pre-wrap">{a.message ?? "—"}</dd></div>
              </dl>
              <form action={updateCommunityApplication.bind(null, a.id)} className="space-y-3">
                <label className="block text-sm font-medium">Status
                  <select name="status" defaultValue={a.status} className="mt-1 block w-full rounded-md border border-line px-3 py-2 text-sm">
                    {["new", "reviewing", "approved", "declined"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-medium">Review notes
                  <textarea name="notes" rows={3} defaultValue={a.review_notes ?? ""} className="mt-1 block w-full rounded-md border border-line px-3 py-2 text-sm" />
                </label>
                <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white">Save review</button>
              </form>
              {!["active", "waiting"].includes(accounts.get(a.id) ?? "") && (
                <div className="border-t border-line pt-5 md:col-span-2">
                  <h2 className="text-sm font-semibold">Member login</h2>
                  {a.status === "approved" ? <Invite application={a} /> : <p className="mt-1 text-sm text-muted">Approve this person to get their personal sign-up link.</p>}
                </div>
              )}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}

function Invite({ application: a }: { application: { id: string; full_name: string; email: string; phone: string | null } }) {
  const link = inviteLink(a);
  return (
    <>
      <p className="mt-1 text-sm text-muted">Only for {a.full_name}: the link shows their details. It works for 14 days. They still confirm their email and choose a password.</p>
      <div className="mt-3 grid gap-3 md:grid-cols-[auto_1fr]">
        <a href={whatsappInvite(a, link)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-white">Send on WhatsApp</a>
        <CopyField value={link} label={`Sign-up link for ${a.full_name}`} />
      </div>
    </>
  );
}
