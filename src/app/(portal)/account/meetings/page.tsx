import { Card, Empty, PageTitle, Status } from "@/components/account/AccountUI";
import { CancelMeetingForm, ConfirmMeetingForm } from "@/components/account/MeetingForms";
import { ConsentField } from "@/components/forms/ConsentFields";
import { CONSENT } from "@/lib/consent";
import { ActionForm, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { cancelMeeting, confirmMeeting, requestMeeting } from "@/app/actions/member";
import { requireMember } from "@/lib/member-auth";
import { COMPANY_SIZES, INDUSTRIES, MEETING_STATUS, meetingStatus, outcomeText, points } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { OFFERED_FIELDS, OFFERED_REQUIRED, offeredRange, offeredTimesText } from "@/lib/meeting-times";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Vendor meetings" };

export default async function Meetings() {
  const member = await requireMember();
  const db = createServiceClient();
  const [config, { data: meetings }, { data: vendorUsers }] = await Promise.all([
    getRewardsConfig(),
    db.from("vendor_meetings")
      .select("id, reference, topic, mode, preferred_times, scheduled_at, meeting_details, status, member_completed, cancel_reason, resolution_note, outcome, created_at, contact_shared_at, vendor:vendors(name), transaction:reward_transactions(points)")
      .eq("member_id", member.id).order("created_at", { ascending: false }).limit(100),
    db.from("vendor_users").select("vendor:vendors(id, name, status)").eq("is_active", true),
  ]);
  const vendors = [...new Map((vendorUsers ?? []).filter((v) => v.vendor?.status === "approved").map((v) => [v.vendor!.id, v.vendor!.name]))].sort((a, b) => a[1].localeCompare(b[1]));
  const range = offeredRange();
  const activity = config?.activities.find((a) => a.key === "vendor_meeting");
  return (
    <div className="space-y-6">
      <PageTitle title="Vendor meetings" description={`Request a meeting, attend it, then confirm it happened. The vendor confirms separately.${activity?.enabled ? ` When both answers match you earn ${points(activity.points)} points. Booking alone earns nothing, and buying makes no difference.` : ""}`} />

      {meetings?.map((m) => {
        const st = meetingStatus(m);
        const canAnswer = m.member_completed === null && m.scheduled_at && ["awaiting", "confirmed_by_vendor", "disputed"].includes(st) && !m.resolution_note;
        return (
          <Card key={m.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold">{m.vendor?.name}</h2>
                <p className="mt-0.5 text-sm text-ink-soft">{m.topic}</p>
                <p className="mt-1 text-xs text-muted">{m.reference} · {m.mode === "virtual" ? "Virtual" : "In person"} · {m.scheduled_at ? formatDateTime(m.scheduled_at) : `requested ${formatDate(m.created_at)}`}</p>
              </div>
              {/* The vendor's answer stays private until the member has given their own. */}
              <div className="text-right">{canAnswer ? <Status value="awaiting" label={MEETING_STATUS.awaiting} /> : <Status value={st} label={MEETING_STATUS[st]} />}{m.transaction && <p className="mt-1 font-display text-sm font-bold">+{points(m.transaction.points)}</p>}</div>
            </div>
            {st === "scheduled" && m.meeting_details && <p className="mt-3 whitespace-pre-line break-words rounded-lg bg-paper px-4 py-3 text-sm">{m.meeting_details}</p>}
            {st === "requested" && <p className="mt-3 text-sm text-muted">{m.contact_shared_at ? "Waiting for the vendor to confirm a time." : "The vendor sees only your industry and company size for now, and can't confirm a time yet. You can cancel and ask another vendor."}</p>}
            {st === "requested" && m.preferred_times && <p className="mt-2 text-sm"><strong>You offered:</strong> {offeredTimesText(m.preferred_times)}</p>}
            {st === "confirmed_by_member" && <p className="mt-3 text-sm text-muted">You&apos;ve confirmed. Waiting for the vendor.</p>}
            {st === "disputed" && !canAnswer && <p className="mt-3 text-sm text-muted">The two answers don&apos;t match, so our team is reviewing this meeting.</p>}
            {st === "cancelled" && (m.resolution_note || m.cancel_reason) && <p className="mt-3 text-sm text-muted">{m.resolution_note || m.cancel_reason}</p>}
            {st === "verified" && !m.transaction && <p className="mt-3 text-sm text-muted">No points for this one: {outcomeText(m.outcome).replace(/^\w/, (c) => c.toLowerCase())}.</p>}
            {canAnswer && <ConfirmMeetingForm action={confirmMeeting.bind(null, m.id)} name={m.vendor?.name ?? ""} />}
            {(st === "requested" || st === "scheduled") && <CancelMeetingForm action={cancelMeeting.bind(null, m.id)} />}
          </Card>
        );
      })}

      <Card title="Request a meeting" id="request">
        {!config?.settings.programme_enabled ? <Empty>Meeting requests open when the programme launches.</Empty> : vendors.length ? (
          <ActionForm action={requestMeeting} spamProtection={false} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField name="vendorId" label="Vendor" required options={vendors.map(([value, label]) => ({ value, label }))} />
              <SelectField name="mode" label="Format" required options={[{ value: "virtual", label: "Virtual" }, { value: "in_person", label: "In person" }]} />
            </div>
            {(member.company_size === null || (member.company_size && !member.industry)) && (
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField name="industry" label="Your company's industry" required defaultValue={member.industry ?? ""} options={INDUSTRIES.map((v) => ({ value: v, label: v }))} />
                <SelectField name="companySize" label="People in your company" required defaultValue={String(member.company_size ?? "")} options={[...COMPANY_SIZES]} />
              </div>
            )}
            <TextField name="topic" label="Topic" required placeholder="e.g. Cloud security assessment" maxLength={160} />
            <TextAreaField name="agenda" label="What you'd like to discuss" required rows={4} />
            <fieldset>
              <legend className="font-semibold">When can you meet?</legend>
              <p className="mt-1 text-sm text-muted">Offer two or three times, in India time (IST), at least 24 hours from now. The vendor confirms one of them.</p>
              <div className="mt-4 grid gap-5 sm:grid-cols-3">
                {OFFERED_FIELDS.map((name, i) => <TextField key={name} name={name} type="datetime-local" label={`Option ${i + 1}`} required={i < OFFERED_REQUIRED} {...range} />)}
              </div>
            </fieldset>
            <ConsentField text={CONSENT.meeting} />
            <SubmitButton pendingLabel="Sending…">Send request</SubmitButton>
          </ActionForm>
        ) : <Empty>No vendors are taking meeting requests yet. You can send an enquiry from any vendor&apos;s profile.</Empty>}
      </Card>
    </div>
  );
}
