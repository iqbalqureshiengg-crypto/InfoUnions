import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/account/AuthForms";
import { Notice } from "@/components/ui/EmptyState";
import { readInvite } from "@/lib/application-invite";
import { getCurrentMember, safeNext } from "@/lib/member-auth";
import { continuityReady, REWARDS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Join with your personal email" };

export default async function RequestAccess({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(firstParam(sp.next), "");
  if (await getCurrentMember()) redirect(next || "/account");
  if (!continuityReady((await getRewardsConfig())?.settings)) redirect("/account/register");
  const ref = firstParam(sp.ref);
  const known = (await readInvite(firstParam(sp.invite))) ?? undefined;
  return (
    <>
      <h1 className="text-xl font-bold">Join with your personal email</h1>
      <p className="mb-6 mt-1 text-sm leading-6 text-muted">For IT and security leaders without an official email to share. After you confirm your address, our team checks your LinkedIn profile and emails you.</p>
      {known && <div className="mb-6"><Notice>Welcome, {known.fullName}. We&apos;ve filled in what you told us earlier. Please check it, complete anything that&apos;s missing and answer the questions at the end.</Notice></div>}
      <RegisterForm access known={known} next={next || undefined} programme={REWARDS.programme} referralCode={ref && /^[a-z0-9]{4,12}$/i.test(ref) ? ref.toUpperCase() : undefined} />
      <p className="mt-6 border-t border-line pt-5 text-sm text-muted">Have an official email? <Link href="/account/register" className="font-semibold text-brand">Join straight away</Link>.</p>
    </>
  );
}
