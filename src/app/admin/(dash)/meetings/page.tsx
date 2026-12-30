import { offeredTimesText } from "@/lib/meeting-times";
import Link from "next/link";
import { AdminHeader, FilterBar, StatusPill, Table, Td, filterInput } from "@/components/admin/AdminUI";
import { requireAdminPage } from "@/lib/auth";
import { MEETING_STATUS, meetingStatus } from "@/lib/rewards/config";
import { createSessionClient } from "@/lib/supabase/server";
import { firstParam, formatDate, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Vendor meetings" };
const PILL: Record<string, string> = { requested: "new", awaiting: "under_review", disputed: "under_review", scheduled: "in_progress", verified: "approved", cancelled: "cancelled" };

export default async function MeetingsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("inquiries");
  const status = firstParam((await searchParams).status);
  const db = await createSessionClient();
  let query = db.from("vendor_meetings")
    .select("*, member:members(full_name, designation, company, email, phone, industry, company_size), vendor:vendors(id, name)")
    .order("created_at", { ascending: false }).limit(300);
  if (status && status !== "awaiting" && status in MEETING_STATUS) query = query.eq("status", status);
  if (status === "awaiting") query = query.eq("status", "scheduled").lte("scheduled_at", new Date().toISOString());
  const { data } = await query;
  return (
    <>
      <AdminHeader title="Vendor meetings" description="Every meeting members have asked for, with what each side sees." />
      <FilterBar action="/admin/meetings">
        <label className="text-xs font-semibold text-muted">Status<br />
          <select name="status" defaultValue={status ?? ""} className={filterInput}>
            <option value="">All statuses</option>
            {Object.entries(MEETING_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </FilterBar>
      <Table head={["Meeting", "Member", "Vendor", "What they want", "When", "Status"]} empty={!data?.length}>
        {(data ?? []).map((m) => {
          const st = meetingStatus(m);
          return (
            <tr key={m.id}>
              <Td className="whitespace-nowrap text-xs"><strong>{m.reference}</strong><br />{formatDateTime(m.created_at)}</Td>
              <Td className="text-xs"><span className="text-sm font-semibold">{m.member?.full_name}</span><br />{[m.member?.designation, m.member?.company].filter(Boolean).join(", ")}<br />{m.member?.email}<br />{m.member?.phone}</Td>
              <Td className="text-xs"><Link href={`/admin/marketplace/vendors/${m.vendor?.id}`} className="text-sm font-semibold hover:text-brand">{m.vendor?.name}</Link><br />{m.contact_shared_at ? "Sees the contact details" : <span className="text-brand">Sees only industry and size</span>}</Td>
              <Td className="max-w-72 text-xs"><strong>{m.topic}</strong>{m.agenda && <p className="mt-1 whitespace-pre-wrap break-words text-muted">{m.agenda}</p>}</Td>
              <Td className="max-w-56 text-xs">{m.mode === "virtual" ? "Virtual" : "In person"}<br />{m.scheduled_at ? <><strong>{formatDateTime(m.scheduled_at)}</strong>{m.meeting_details && <p className="mt-1 whitespace-pre-wrap break-words text-muted">{m.meeting_details}</p>}</> : m.preferred_times ? `Offered: ${offeredTimesText(m.preferred_times)}` : "No preference given"}</Td>
              <Td><StatusPill status={PILL[st] ?? "read"} label={MEETING_STATUS[st]} />{st === "requested" && m.waiting_email_at && <p className="mt-1 max-w-40 text-xs text-muted">Member told on {formatDate(m.waiting_email_at)} that there is no date yet</p>}{m.cancel_reason && <p className="mt-1 max-w-40 text-xs text-muted">{m.cancel_reason}</p>}</Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
