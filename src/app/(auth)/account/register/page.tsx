import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/account/AuthForms";
import { PointsCoin, PointsWordmark } from "@/components/rewards/InfoPoints";
import { Notice } from "@/components/ui/EmptyState";
import { readInvite } from "@/lib/application-invite";
import { getCurrentMember, safeNext } from "@/lib/member-auth";
import { continuityReady, REWARDS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Create your account" };

export default async function Register({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(firstParam(sp.next), "");
  if (await getCurrentMember()) redirect(next || "/account");
  const ref = firstParam(sp.ref);
  const invite = firstParam(sp.invite);
  const known = (await readInvite(invite)) ?? undefined;
  const config = await getRewardsConfig();
  const ready = continuityReady(config?.settings);
  const carry = new URLSearchParams({ ...(next && { next }), ...(ref && { ref }), ...(known && invite && { invite }) }).toString();
  return (
    <>
      <div className="mb-5 flex items-center gap-3 border-b border-line pb-5"><PointsCoin className="h-11 w-11" /><p><PointsWordmark className="text-xl" /><span className="block text-xs text-muted">{REWARDS.programme}</span></p></div>
      <h1 className="text-xl font-bold">Create your account</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Already a member? <Link href={next ? `/account/login?next=${encodeURIComponent(next)}` : "/account/login"} className="font-semibold text-brand">Sign in</Link></p>
      {!config?.settings.programme_enabled && <div className="mb-6"><Notice>{REWARDS.programme} hasn&apos;t launched yet, so no points are being earned at the moment.</Notice></div>}
      {known && <div className="mb-6"><Notice>Welcome, {known.fullName}. We&apos;ve filled in what you told us earlier. Please check it, complete anything that&apos;s missing and answer the questions at the end.</Notice></div>}
      <RegisterForm known={known} personalEmail={ready} noWorkEmailHref={ready && config?.settings.require_work_email ? `/account/request-access${carry && `?${carry}`}` : undefined} next={next || undefined} programme={REWARDS.programme} referralCode={ref && /^[a-z0-9]{4,12}$/i.test(ref) ? ref.toUpperCase() : undefined} />
    </>
  );
}
