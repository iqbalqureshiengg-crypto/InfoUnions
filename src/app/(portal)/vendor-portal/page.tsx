import { Card, Empty, PageTitle, Status } from "@/components/account/AccountUI";
import { ActionForm, SubmitButton, TextAreaField } from "@/components/forms/FormKit";
import { decideEnquiry } from "@/app/actions/vendor-portal";
import { requireVendorUser } from "@/lib/member-auth";
import { ENQUIRY_STATUS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Enquiries" };

export default async function VendorEnquiries() {
  const vendor = await requireVendorUser();
  // Only enquiries our team has released: buyers were promised a review before their contact details are shared.
  const [config, { data }] = await Promise.all([
    getRewardsConfig(),
    createServiceClient().from("enquiry_rewards")
      .select("inquiry_id, status, released_at, rejection_reason, resolution_note, inquiry:vendor_inquiries(reference, buyer_name, buyer_designation, buyer_company, buyer_email, buyer_phone, solution_required, requirement, budget, timeline)")
      .eq("vendor_id", vendor.vendorId).not("released_at", "is", null).order("released_at", { ascending: false }).limit(200),
  ]);
  const rows = [...(data ?? [])].sort((a, b) => Number(b.status === "under_review") - Number(a.status === "under_review"));
  return (
    <div className="space-y-6">
      <PageTitle title="Enquiries" description={`Tell us whether each enquiry is genuine and relevant to what you offer, within ${config?.settings.enquiry_review_days ?? 7} days if you can. Whether it leads to a sale doesn't matter.`} />
      {rows.length ? rows.map(({ inquiry: i, ...e }) => i && (
        <Card key={e.inquiry_id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold">{i.solution_required}</h2>
              <p className="mt-1 text-xs text-muted">{i.reference} · received {formatDate(e.released_at)}</p>
            </div>
            <Status value={e.status === "under_review" ? "awaiting" : e.status} label={e.status === "under_review" ? "Needs your answer" : ENQUIRY_STATUS[e.status]} />
          </div>
          <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6">{i.requirement}</p>
          <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
            <div><dt className="text-xs text-muted">Contact</dt><dd className="mt-0.5 font-medium">{i.buyer_name}<br />{i.buyer_designation}, {i.buyer_company}</dd></div>
            <div className="min-w-0"><dt className="text-xs text-muted">Reach them</dt><dd className="mt-0.5 break-words font-medium"><a href={`mailto:${i.buyer_email}`} className="hover:text-brand">{i.buyer_email}</a><br /><a href={`tel:${i.buyer_phone}`} className="hover:text-brand">{i.buyer_phone}</a></dd></div>
            <div><dt className="text-xs text-muted">Budget and timeline</dt><dd className="mt-0.5 font-medium">{i.budget ?? "Not given"}<br />{i.timeline ?? ""}</dd></div>
          </dl>
          {e.status === "under_review" && (
            <ActionForm action={decideEnquiry.bind(null, e.inquiry_id)} spamProtection={false} className="mt-5 space-y-4 rounded-xl bg-paper p-4">
              <fieldset>
                <legend className="text-sm font-semibold">Is this enquiry genuine and relevant?</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[["valid", "Yes, it's valid"], ["invalid", "No, it isn't"]].map(([v, l]) => (
                    <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-4 text-sm has-[:checked]:border-ink">
                      <input type="radio" name="decision" value={v} className="h-4 w-4 accent-[#C61000]" /> {l}
                    </label>
                  ))}
                </div>
              </fieldset>
              <TextAreaField name="reason" label="Reason" rows={2} hint="Needed if you choose no. The person who sent the enquiry sees it." />
              <SubmitButton variant="dark" pendingLabel="Saving…">Save answer</SubmitButton>
            </ActionForm>
          )}
          {e.rejection_reason && e.status !== "validated" && <p className="mt-4 rounded-lg bg-paper px-4 py-3 text-sm"><strong>Your reason:</strong> {e.rejection_reason}</p>}
          {e.status === "disputed" && <p className="mt-3 text-sm text-muted">The member disagrees, so our team is reviewing this. We&apos;ll contact you if we need anything.</p>}
          {e.resolution_note && <p className="mt-3 text-sm"><strong>Our decision:</strong> {e.resolution_note}</p>}
        </Card>
      )) : <Empty>Enquiries from community members appear here once our team has reviewed them.</Empty>}
    </div>
  );
}
