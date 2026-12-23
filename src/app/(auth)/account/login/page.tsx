import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/account/AuthForms";
import { Notice } from "@/components/ui/EmptyState";
import { getCurrentMember, safeNext } from "@/lib/member-auth";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Member sign in" };

export default async function MemberLogin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(firstParam(sp.next));
  if (await getCurrentMember()) redirect(next);
  return (
    <>
      {firstParam(sp.deleted) && <div className="mb-6" role="status"><Notice tone="success"><strong>Your account has been deleted.</strong> Your personal details have been removed.</Notice></div>}
      <h1 className="text-xl font-bold">Member sign in</h1>
      <p className="mb-6 mt-1 text-sm text-muted">New here? <Link href={next === "/account" ? "/account/register" : `/account/register?next=${encodeURIComponent(next)}`} className="font-semibold text-brand">Create a free account</Link></p>
      <SignInForm area="member" next={next} />
      <p className="mt-6 border-t border-line pt-5 text-center text-xs text-muted">Solution provider? <Link href="/vendor-portal/login" className="font-semibold text-ink hover:text-brand">Vendor portal</Link></p>
    </>
  );
}
