import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, ConfigWarning } from "@/components/admin/AdminUI";
import { EventForm } from "@/components/admin/EventForm";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { isoToIstInput } from "@/lib/admin/helpers";
import type { AgendaItem, Speaker } from "@/lib/types";
import { saveEvent } from "@/app/admin/actions/events";

export const metadata = { title: "Edit event" };

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdminPage("events");
  const { id } = await params;
  const { saved } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const { data: e } = await db.from("events").select("*").eq("id", id).maybeSingle();
  if (!e) notFound();
  const agenda = (Array.isArray(e.agenda) ? e.agenda : []) as AgendaItem[];
  const speakers = (Array.isArray(e.speakers) ? e.speakers : []) as Speaker[];
  return (
    <>
      <AdminHeader
        title="Edit event"
        back={{ href: "/admin/events", label: "Events" }}
        actions={<Link href={`/admin/events/${id}/registrations`} className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold">Registrations</Link>}
      />
      {saved && <ConfigWarning>Event created.</ConfigWarning>}
      <EventForm
        action={saveEvent.bind(null, id)}
        values={{
          ...e,
          startsInput: isoToIstInput(e.starts_at),
          endsInput: isoToIstInput(e.ends_at),
          agendaText: agenda.map((a) => [a.time, a.title, a.description].filter(Boolean).join(" | ")).join("\n"),
          speakersText: speakers.map((s) => [s.name, s.designation, s.company].filter(Boolean).join(" | ")).join("\n"),
        }}
      />
    </>
  );
}
