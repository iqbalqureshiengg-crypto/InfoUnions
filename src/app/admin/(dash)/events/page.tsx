import Link from "next/link";
import { AdminHeader, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { SampleBadge } from "@/components/ui/Badge";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { eventTypeLabel } from "@/lib/constants";
import { cn, formatDateTime } from "@/lib/utils";
import { deleteEvent } from "@/app/admin/actions/events";

export const metadata = { title: "Events" };

export default async function EventsAdmin({ searchParams }: { searchParams: Promise<{ when?: string }> }) {
  await requireAdminPage("events");
  const { when } = await searchParams;
  const past = when === "past";
  const db = await createSessionClient();
  const now = new Date().toISOString();
  let q = db.from("events").select("id, title, slug, status, starts_at, city, event_type, is_sample, registration_open, event_registrations(count)").order("starts_at", { ascending: !past });
  q = past ? q.lt("starts_at", now) : q.gte("starts_at", now);
  const { data } = await q;
  return (
    <>
      <AdminHeader title="Events & Registrations" description="Create events and manage registrations." actions={<Link href="/admin/events/new" className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white">New event</Link>} />
      <div className="mb-5 inline-flex rounded-lg border border-line bg-white p-1">
        {[["Upcoming", "/admin/events"], ["Past events", "/admin/events?when=past"]].map(([l, h]) => (
          <Link key={h} href={h} className={cn("rounded-md px-4 py-1.5 text-sm font-semibold", (h.includes("past") === past) ? "bg-ink text-white" : "text-stone")}>{l}</Link>
        ))}
      </div>
      <Table head={["Event", "Category", "Date", "Status", "Registrations", "Actions"]} empty={!data?.length}>
        {(data ?? []).map((e) => (
          <tr key={e.id}>
            <Td><Link href={`/admin/events/${e.id}`} className="font-semibold hover:text-brand">{e.title}</Link><div className="mt-1 flex gap-1.5 text-xs text-muted">{e.city}{e.is_sample && <SampleBadge />}</div></Td>
            <Td className="text-xs">{eventTypeLabel(e.event_type)}</Td>
            <Td className="whitespace-nowrap text-xs">{formatDateTime(e.starts_at)}</Td>
            <Td><StatusPill status={e.status} />{!e.registration_open && <span className="ml-1 text-xs text-muted">Reg. closed</span>}</Td>
            <Td><Link href={`/admin/events/${e.id}/registrations`} className="font-semibold text-brand">{(e.event_registrations as unknown as Array<{ count: number }>)?.[0]?.count ?? 0} →</Link></Td>
            <Td>
              <div className="flex gap-3 text-xs font-semibold">
                <Link href={`/admin/events/${e.id}`} className="text-brand">Edit</Link>
                {e.status === "published" && <Link href={`/events/${e.slug}`} target="_blank" className="text-muted">View</Link>}
                <form action={deleteEvent.bind(null, e.id)}><button className="text-muted hover:text-brand">Delete</button></form>
              </div>
            </Td>
          </tr>
        ))}
      </Table>
      <p className="mt-3 text-xs text-muted">Deleting an event also deletes its registrations.</p>
    </>
  );
}
