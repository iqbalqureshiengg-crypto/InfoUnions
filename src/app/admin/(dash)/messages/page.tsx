import { AdminHeader, StatusPill } from "@/components/admin/AdminUI";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { updateMessageStatus } from "@/app/admin/actions/audience";

export const metadata = { title: "Messages" };

export default async function MessagesAdmin() {
  await requireAdminPage("messages");
  const db = await createSessionClient();
  const { data } = await db.from("contact_messages").select("*").neq("status", "archived").order("created_at", { ascending: false }).limit(300);
  return (
    <>
      <AdminHeader title="Messages" description="Contact and partnership messages from the website. Archived messages are hidden." />
      <div className="space-y-3">
        {!data?.length && <p className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">No messages.</p>}
        {(data ?? []).map((m) => (
          <article key={m.id} className="rounded-xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{m.subject || `${m.kind} message`} <span className="ml-2 rounded bg-paper px-2 py-0.5 text-xs capitalize text-stone">{m.kind}</span></p>
                <p className="text-xs text-muted">{m.full_name}{m.designation ? `, ${m.designation}` : ""}{m.company ? ` · ${m.company}` : ""} · <a href={`mailto:${m.email}`} className="text-brand">{m.email}</a>{m.phone ? ` · ${m.phone}` : ""} · {formatDateTime(m.created_at)}</p>
              </div>
              <form action={updateMessageStatus.bind(null, m.id)} className="flex items-center gap-2">
                <StatusPill status={m.status} />
                <select name="status" defaultValue={m.status} className="rounded border border-line px-2 py-1 text-xs">
                  {["new", "read", "archived"].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button className="text-xs font-semibold text-brand">Save</button>
              </form>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{m.message}</p>
          </article>
        ))}
      </div>
    </>
  );
}
