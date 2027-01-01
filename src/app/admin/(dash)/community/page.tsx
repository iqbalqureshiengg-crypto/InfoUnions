import Link from "next/link";
import { AdminHeader, StatusPill } from "@/components/admin/AdminUI";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";
import { updateCommunityApplication } from "@/app/admin/actions/audience";

export const metadata = { title: "Community applications" };

export default async function CommunityAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminPage("community");
  const { status = "all" } = await searchParams;
  const db = await createSessionClient();
  let q = db.from("community_applications").select("*").order("created_at", { ascending: false }).limit(300);
  if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <AdminHeader title="Community applications" description="Sent through the old community form. New people now create a member account and appear under Members. Approving here only records your decision: it sends no email and creates no login." />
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
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
