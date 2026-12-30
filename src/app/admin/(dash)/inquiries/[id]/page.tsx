import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, Phone, Building2, Send } from "lucide-react";
import { AdminHeader, ConfigWarning, Panel, StatusPill } from "@/components/admin/AdminUI";
import { InquiryRewards } from "@/components/admin/InquiryRewards";
import { ActionForm, SelectField, SubmitButton, TextAreaField } from "@/components/forms/FormKit";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { isEmailConfigured } from "@/lib/email/send";
import { INQUIRY_STATUSES, inquiryStatusLabel } from "@/lib/constants";
import { getVendorPlan } from "@/lib/vendor-plan";
import { formatDateTime } from "@/lib/utils";
import { addInquiryNote, assignInquiry, forwardInquiry, updateInquiryStatus } from "@/app/admin/actions/inquiries";

export const metadata = { title: "Inquiry" };

const EVENT_LABELS: Record<string, string> = {
  created: "Inquiry submitted",
  status_changed: "Status changed",
  note_added: "Internal note added",
  assigned: "Assignment changed",
  forwarded: "Forwarded to vendor",
  forward_failed: "Forwarding failed",
  email_sent: "Email sent",
  email_failed: "Email not sent",
};

export default async function InquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("inquiries");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const { data: inq } = await db
    .from("vendor_inquiries")
    .select("*, category:vendor_categories(name), vendor:vendors(name, slug, status)")
    .eq("id", id)
    .maybeSingle();
  if (!inq) notFound();

  const [{ data: notes }, { data: events }, { data: team }, { data: priv }] = await Promise.all([
    db.from("inquiry_notes").select("*").eq("inquiry_id", id).order("created_at", { ascending: false }),
    db.from("inquiry_events").select("*").eq("inquiry_id", id).order("created_at", { ascending: false }),
    db.from("admin_users").select("id, full_name, email").eq("is_active", true).order("full_name"),
    inq.vendor_id ? db.from("vendor_private").select("business_email").eq("vendor_id", inq.vendor_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const vendor = inq.vendor as { name: string; slug: string; status: string } | null;
  const shared = Boolean(inq.contact_shared_at) || (inq.vendor_id ? (await getVendorPlan(inq.vendor_id)).premium : false);
  const category = inq.category as { name: string } | null;
  const emailReady = isEmailConfigured();
  const vendorEmail = priv?.business_email ?? null;

  const rows: Array<[string, string | null]> = [
    ["Solution required", inq.solution_required],
    ["Marketplace category", category?.name ?? "Not matched"],
    ["Estimated budget", inq.budget],
    ["Expected timeline", inq.timeline],
    ["Submitted", formatDateTime(inq.created_at)],
    ["Privacy consent", inq.consent_given ? `Given ${formatDateTime(inq.consent_at)}` : "No"],
    ["Buyer confirmation email", inq.buyer_confirmation_sent ? "Sent" : "Not sent"],
    ["Admin notification email", inq.admin_notification_sent ? "Sent" : "Not sent"],
    ["Forwarded", inq.forwarded_at ? `${formatDateTime(inq.forwarded_at)} to ${inq.forwarded_to_email}` : "Not yet"],
  ];

  return (
    <>
      <AdminHeader
        back={{ href: "/admin/inquiries", label: "All inquiries" }}
        title={`Inquiry ${inq.reference}`}
        description={<>For <strong>{inq.vendor_name_snapshot}</strong>{vendor?.status && vendor.status !== "approved" ? ` (vendor ${vendor.status})` : ""}</>}
        actions={<StatusPill status={inq.status} label={inquiryStatusLabel(inq.status)} />}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Buyer">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-lg font-bold">{inq.buyer_name}</p>
                <p className="text-sm text-muted">{inq.buyer_designation}</p>
              </div>
              <ul className="space-y-1.5 text-sm">
                <li className="flex items-center gap-2"><Building2 className="h-4 w-4 text-brand" /> {inq.buyer_company}</li>
                <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand" /> <a href={`mailto:${inq.buyer_email}`} className="hover:text-brand">{inq.buyer_email}</a></li>
                <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand" /> <a href={`tel:${inq.buyer_phone}`}>{inq.buyer_phone}</a></li>
              </ul>
            </div>
          </Panel>
          <Panel title="Requirement">
            <p className="whitespace-pre-wrap text-sm leading-6">{inq.requirement}</p>
            <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-line pt-5 text-sm sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="font-medium">{v ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Internal notes">
            <ActionForm action={addInquiryNote.bind(null, id)} spamProtection={false} className="space-y-3">
              <TextAreaField name="body" label="Add a note (only visible to the team)" required rows={3} />
              <SubmitButton variant="dark" pendingLabel="Saving…">Add note</SubmitButton>
            </ActionForm>
            <ul className="mt-6 space-y-4">
              {(notes ?? []).map((n) => (
                <li key={n.id} className="rounded-lg bg-paper p-4">
                  <p className="whitespace-pre-wrap text-sm">{n.body}</p>
                  <p className="mt-2 text-xs text-muted">{n.author_name} · {formatDateTime(n.created_at)}</p>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="History">
            <ol className="space-y-3 border-l-2 border-line pl-5">
              {(events ?? []).map((e) => {
                const d = (e.details ?? {}) as Record<string, string | null>;
                const detail =
                  e.event_type === "status_changed" ? `${inquiryStatusLabel(d.from ?? "")} → ${inquiryStatusLabel(d.to ?? "")}`
                  : e.event_type === "assigned" ? `To ${d.to}`
                  : e.event_type === "forwarded" ? `To ${d.to}${d.note ? ` · Note: ${d.note}` : ""}`
                  : e.event_type === "forward_failed" ? `To ${d.to}: ${d.result}`
                  : e.event_type === "email_sent" || e.event_type === "email_failed" ? `${(d.email ?? "").replace(/_/g, " ")}: ${d.result}`
                  : e.event_type === "created" && d.category ? `Category: ${d.category}` : "";
                return (
                  <li key={e.id} className="relative text-sm">
                    <span className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white ${e.event_type.includes("fail") ? "bg-ink" : "bg-brand"}`} />
                    <p className="font-medium">{EVENT_LABELS[e.event_type] ?? e.event_type} {detail && <span className="font-normal text-muted">· {detail}</span>}</p>
                    <p className="text-xs text-muted">{e.actor_name ?? "System"} · {formatDateTime(e.created_at)}</p>
                  </li>
                );
              })}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <InquiryRewards inquiryId={id} />
          <Panel title="Forward Inquiry to Vendor">
            {!emailReady && <ConfigWarning>Email isn&apos;t configured, so forwarding is disabled. Nothing will be sent.</ConfigWarning>}
            {!vendorEmail && <ConfigWarning>This vendor has no registered business email. Add it on the vendor&apos;s page.</ConfigWarning>}
            <p className="mb-4 text-sm text-muted">
              Sends the buyer&apos;s {shared ? "requirement and contact details" : "solution required, budget and timeline"} to <strong className="text-ink">{vendorEmail ?? "—"}</strong> and sets the status to “Forwarded to Vendor”.
              {inq.forwarded_at && " This inquiry has already been forwarded once."}
            </p>
            {!shared && inq.vendor_id && <p className="mb-4 rounded-lg bg-paper px-4 py-3 text-sm">This vendor is on the Free plan, so the buyer&apos;s name, company, contact details and full requirement are left out. Don&apos;t add them to your message. <Link href={`/admin/marketplace/vendors/${inq.vendor_id}`} className="font-semibold text-brand hover:underline">Change the plan</Link></p>}
            {emailReady && vendorEmail && (
              <ActionForm action={forwardInquiry.bind(null, id)} spamProtection={false} className="space-y-3">
                <TextAreaField name="note" label="Message to the vendor" rows={3} />
                <SubmitButton pendingLabel="Forwarding…" className="w-full">
                  <Send className="h-4 w-4" /> {inq.forwarded_at ? "Forward again" : "Forward Inquiry to Vendor"}
                </SubmitButton>
              </ActionForm>
            )}
          </Panel>
          <Panel title="Lead status">
            <ActionForm action={updateInquiryStatus.bind(null, id)} spamProtection={false} resetOnSuccess={false} className="space-y-3">
              <SelectField
                name="status"
                label="Status"
                required
                defaultValue={inq.status}
                options={INQUIRY_STATUSES.filter((s) => s.value !== "forwarded" || inq.status === "forwarded").map((s) => ({ value: s.value, label: s.label }))}
              />
              <SubmitButton variant="dark" pendingLabel="Saving…">Update status</SubmitButton>
            </ActionForm>
          </Panel>
          <Panel title="Assign to team member">
            <ActionForm action={assignInquiry.bind(null, id)} spamProtection={false} resetOnSuccess={false} className="space-y-3">
              <SelectField
                name="assignedTo"
                label="Team member"
                defaultValue={inq.assigned_to ?? ""}
                placeholder="Unassigned"
                options={(team ?? []).map((t) => ({ value: t.id, label: t.full_name || t.email }))}
              />
              <SubmitButton variant="dark" pendingLabel="Saving…">Save assignment</SubmitButton>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  );
}
