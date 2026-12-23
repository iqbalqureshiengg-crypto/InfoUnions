import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { AdminHeader, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { EventRewards } from "@/components/admin/EventRewards";
import { canAccess, requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { updateRegistrationStatus } from "@/app/admin/actions/events";

export const metadata = { title: "Registrations" };
const STATUSES = ["registered", "confirmed", "waitlisted", "cancelled", "attended"];

export default async function Registrations({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminPage("registrations");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const [{ data: event }, { data: regs }] = await Promise.all([
    db.from("events").select("title, capacity, format").eq("id", id).maybeSingle(),
    db.from("event_registrations").select("*").eq("event_id", id).order("created_at", { ascending: false }),
  ]);
  if (!event) notFound();
  return (
    <>
      <AdminHeader
        title={`Registrations: ${event.title}`}
        description={`${regs?.length ?? 0} registrations${event.capacity ? ` · capacity ${event.capacity}` : ""}`}
        back={{ href: "/admin/events", label: "Events" }}
        actions={<a href={`/api/admin/events/${id}/registrations`} className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold"><Download className="h-4 w-4" /> Export CSV</a>}
      />
      <Table head={["Name", "Designation & company", "Contact", "Registered", "Confirmation email", "Status"]} empty={!regs?.length}>
        {(regs ?? []).map((r) => (
          <tr key={r.id}>
            <Td className="font-semibold">{r.full_name}</Td>
            <Td className="text-xs">{r.designation}<br />{r.company}</Td>
            <Td className="text-xs">{r.email}<br />{r.phone}</Td>
            <Td className="whitespace-nowrap text-xs">{formatDateTime(r.created_at)}</Td>
            <Td className="text-xs">{r.confirmation_email_sent ? "Sent" : "Not sent"}</Td>
            <Td>
              <form action={updateRegistrationStatus.bind(null, id, r.id)} className="flex items-center gap-2">
                <StatusPill status={r.status} />
                <select name="status" defaultValue={r.status} className="rounded border border-line px-2 py-1 text-xs">
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button className="text-xs font-semibold text-brand">Save</button>
              </form>
            </Td>
          </tr>
        ))}
      </Table>
      <EventRewards eventId={id} format={event.format} canEdit={canAccess(admin.role, "events")} />
    </>
  );
}
