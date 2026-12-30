import { Check, Lock } from "lucide-react";
import { Card, PageTitle } from "@/components/account/AccountUI";
import { ActionForm, SubmitButton } from "@/components/forms/FormKit";
import { requestPremium } from "@/app/actions/vendor-portal";
import { requireVendorUser } from "@/lib/member-auth";
import { formatDate } from "@/lib/utils";
import { getVendorPlan } from "@/lib/vendor-plan";

export const metadata = { title: "Premium" };

const ROWS: Array<[what: string, free: string | false, premium: string]> = [
  ["Visitors to your profile", "Graph only", "Graph and exact numbers"],
  ["CXOs who looked at your profile", "How many", "How many"],
  ["Enquiries", "Industry, company size and solution needed", "Company, name, designation, email, phone and full requirement"],
  ["Meeting requests", "Industry and company size", "Company, name, designation, email, phone and topic"],
  ["Arrange meetings", false, "Included"],
];

export default async function Premium() {
  const vendor = await requireVendorUser();
  const { premium, until, requestedAt } = await getVendorPlan(vendor.vendorId);
  return (
    <div className="space-y-6">
      <PageTitle title={premium ? "You're on Premium" : "Premium"} description={premium ? (until ? `Until ${formatDate(until)}.` : "Everything below is switched on.") : "Meet the CXOs who are asking for you."} />
      <Card>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-line"><th className="w-2/5 pb-3 font-semibold"><span className="sr-only">What you get</span></th><th className="pb-3 pr-3 font-display font-bold">Free</th><th className="pb-3 font-display font-bold text-brand">Premium</th></tr></thead>
          <tbody className="divide-y divide-line">
            {ROWS.map(([what, free, paid]) => (
              <tr key={what} className="align-top">
                <th scope="row" className="py-3.5 pr-3 font-semibold">{what}</th>
                <td className="py-3.5 pr-3 text-muted">{free || <><Lock className="h-4 w-4" aria-hidden /><span className="sr-only">Not included</span></>}</td>
                <td className="py-3.5"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />{paid}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {!premium && (
        <Card title={requestedAt ? "We have your request" : "Ask for Premium"}>
          {requestedAt ? <p className="text-sm leading-6 text-ink-soft">You asked on {formatDate(requestedAt)}. Our team will contact you about the price and switch it on.</p> : (
            <>
              <p className="mb-4 text-sm leading-6 text-ink-soft">Our team will contact you about the price. Once Premium is on, your open enquiries and meeting requests show the full details straight away.</p>
              <ActionForm action={requestPremium} spamProtection={false}><SubmitButton pendingLabel="Sending…">Ask for Premium</SubmitButton></ActionForm>
            </>
          )}
        </Card>
      )}
      <p className="text-xs leading-5 text-muted">Contact details are only ever those of people who sent you an enquiry or asked to meet you. People who just looked at your profile stay private on both plans.</p>
    </div>
  );
}
