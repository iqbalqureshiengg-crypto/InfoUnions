import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, Panel, StatusPill } from "@/components/admin/AdminUI";
import { ActionButton, Facts } from "@/components/admin/RewardsUI";
import { checkIn } from "@/app/admin/actions/rewards";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Check in" };

/** Opened by scanning a member's QR code with a phone camera. Only a signed-in team member can confirm. */
export default async function CheckIn({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("registrations");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: r } = await (await createSessionClient()).from("event_registrations")
    .select("id, full_name, email, company, designation, status, event:events(id, title, starts_at, venue, city), attendance:event_attendance(status, recorded_at)").eq("id", id).maybeSingle();
  if (!r) notFound();
  const done = r.attendance?.status === "verified";
  return (
    <div className="mx-auto max-w-lg">
      <AdminHeader title={r.full_name} description={[r.designation, r.company].filter(Boolean).join(", ")} back={{ href: `/admin/events/${r.event?.id}/registrations`, label: "Registrations" }} actions={<StatusPill status={r.status} />} />
      <Panel title={r.event?.title}>
        <Facts rows={[["Starts", formatDateTime(r.event?.starts_at)], ["Venue", [r.event?.venue, r.event?.city].filter(Boolean).join(", ")], ["Email", r.email], ["Checked in", r.attendance && formatDateTime(r.attendance.recorded_at)]]} />
        <div className="mt-6">
          {done ? <p className="rounded-lg bg-ink px-4 py-3 font-semibold text-white">Already checked in</p> : r.attendance?.status === "pending" ? <p className="text-sm">Checked in. Waiting for approval in <Link href="/admin/rewards/review" className="font-semibold text-brand">Reviews &amp; disputes</Link>.</p>
            : <><p className="mb-4 text-sm text-muted">Check that this is the person in front of you, then confirm.</p><ActionButton variant="primary" action={checkIn.bind(null, id)}>Confirm attendance</ActionButton></>}
        </div>
      </Panel>
    </div>
  );
}
