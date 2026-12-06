import { AdminHeader } from "@/components/admin/AdminUI";
import { EventForm } from "@/components/admin/EventForm";
import { requireAdminPage } from "@/lib/auth";
import { saveEvent } from "@/app/admin/actions/events";

export const metadata = { title: "New event" };

export default async function NewEvent() {
  await requireAdminPage("events");
  return (
    <>
      <AdminHeader title="New event" back={{ href: "/admin/events", label: "Events" }} />
      <EventForm action={saveEvent.bind(null, null)} />
    </>
  );
}
