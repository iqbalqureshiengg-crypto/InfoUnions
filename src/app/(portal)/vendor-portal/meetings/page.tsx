import { Card, Empty, PageTitle, Status } from "@/components/account/AccountUI";
import { CancelMeetingForm, ConfirmMeetingForm } from "@/components/account/MeetingForms";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { cancelVendorMeeting, confirmVendorMeeting, scheduleMeeting } from "@/app/actions/vendor-portal";
import { isoToIstInput } from "@/lib/admin/helpers";
import { requireVendorUser } from "@/lib/member-auth";
import { companyHint, MEETING_STATUS, meetingStatus } from "@/lib/rewards/config";
import { ChooseTime } from "@/components/vendor/ChooseTime";
import { Locked } from "@/components/vendor/Locked";
import { getVendorPlan } from "@/lib/vendor-plan";
import { getPortalMeetings } from "@/lib/vendor-portal-data";
import { offeredTimes, offeredTimesText, openTimes } from "@/lib/meeting-times";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Meetings" };

export default async function VendorMeetings() {
  const vendor = await requireVendorUser();
  const { premium } = await getVendorPlan(vendor.vendorId);
  const data = await getPortalMeetings(vendor);
  return (
    <div className="space-y-6">
      <PageTitle title="Meetings" description={!premium ? "Companies that are interested in meeting you. Premium shows who is asking and lets you arrange the meeting." : "Confirm a time for each request. After the meeting, confirm whether it took place. The member confirms separately, and we compare the two answers."} />
      {data.length ? data.map((m) => {
        const st = meetingStatus(m);
        // Until the details are shared (Premium), only the industry and company size leave the server.
        if (!m.contact_shared_at) return (
          <Card key={m.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="font-bold">{companyHint(m.member)}</h2><p className="mt-1 text-xs text-muted">{m.reference} · requested {formatDate(m.created_at)}</p></div>
              <Status value={st} label={MEETING_STATUS[st]} />
            </div>
            {st === "requested" && <><div className="mt-4"><Locked>They are interested in meeting you. See who it is, and arrange the meeting, with Premium.</Locked></div><CancelMeetingForm action={cancelVendorMeeting.bind(null, m.id)} /></>}
          </Card>
        );
        const times = st === "requested" ? openTimes(m.preferred_times) : [];
        const canAnswer = m.vendor_completed === null && m.scheduled_at && ["awaiting", "confirmed_by_member", "disputed"].includes(st) && !m.resolution_note;
        return (
          <Card key={m.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold">{m.member?.full_name}</h2>
                <p className="text-sm text-ink-soft">{[m.member?.designation, m.member?.company].filter(Boolean).join(", ")}</p>
                <p className="mt-1 text-xs text-muted">{m.reference} · {m.mode === "virtual" ? "Virtual" : "In person"} · {m.scheduled_at ? formatDateTime(m.scheduled_at) : `requested ${formatDate(m.created_at)}`}</p>
              </div>
              {/* The member's answer stays private until the vendor has given their own. */}
              {canAnswer ? <Status value="awaiting" label="Needs your answer" /> : <Status value={st} label={MEETING_STATUS[st]} />}
            </div>
            <p className="mt-4 text-sm font-semibold">{m.topic}</p>
            {m.agenda && <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-ink-soft">{m.agenda}</p>}
            {st === "requested" && !times.length && m.preferred_times && <p className="mt-3 text-sm"><strong>{offeredTimes(m.preferred_times).length ? "Times offered, now past:" : "Preferred times:"}</strong> {offeredTimesText(m.preferred_times)}</p>}
            {["requested", "scheduled", "awaiting"].includes(st) && <p className="mt-3 break-words text-sm text-muted"><a href={`mailto:${m.member?.email}`} className="hover:text-brand">{m.member?.email}</a>{m.member?.phone && ` · ${m.member.phone}`}</p>}
            {st === "scheduled" && m.meeting_details && <p className="mt-3 whitespace-pre-line break-words rounded-lg bg-paper px-4 py-3 text-sm">{m.meeting_details}</p>}
            {(st === "requested" || st === "scheduled") && (
              <details className="mt-4" open={st === "requested"}>
                <summary className="cursor-pointer text-sm font-semibold text-brand">{st === "requested" ? "Confirm a time" : "Change the time"}</summary>
                <ActionForm action={scheduleMeeting.bind(null, m.id)} spamProtection={false} resetOnSuccess={false} className="mt-4 space-y-4">
                  {times.length ? <ChooseTime times={times.map((t) => ({ value: t, label: formatDateTime(t) }))} />
                    : <TextField name="scheduledAt" type="datetime-local" label="Date and time (IST)" required defaultValue={isoToIstInput(m.scheduled_at)} className="max-w-xs" />}
                  <TextAreaField name="details" label={m.mode === "virtual" ? "Joining link and details" : "Address and details"} required rows={2} defaultValue={m.meeting_details ?? ""} />
                  <SubmitButton pendingLabel="Saving…">Schedule meeting</SubmitButton>
                </ActionForm>
              </details>
            )}
            {(st === "requested" || st === "scheduled") && <CancelMeetingForm action={cancelVendorMeeting.bind(null, m.id)} />}
            {canAnswer && <ConfirmMeetingForm action={confirmVendorMeeting.bind(null, m.id)} name={m.member?.full_name ?? ""} />}
            {st === "confirmed_by_vendor" && <p className="mt-3 text-sm text-muted">Your answer is saved. Waiting for the member.</p>}
            {st === "disputed" && !canAnswer && <p className="mt-3 text-sm text-muted">The two answers don&apos;t match, so our team is reviewing this meeting.</p>}
            {st === "cancelled" && m.cancel_reason && <p className="mt-3 text-sm text-muted">{m.cancel_reason}</p>}
            {m.resolution_note && <p className="mt-3 text-sm"><strong>Our decision:</strong> {m.resolution_note}</p>}
          </Card>
        );
      }) : <Empty>Meeting requests from community members will appear here.</Empty>}
    </div>
  );
}
