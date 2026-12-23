import Link from "next/link";
import { SetPasswordForm } from "@/components/account/AuthForms";
import { Notice } from "@/components/ui/EmptyState";
import { safeNext } from "@/lib/member-auth";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Choose a password" };

// The link is only used up when the form is submitted, so email scanners that open it don't break it.
export default async function SetPassword({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const type = firstParam(sp.type) ?? "";
  const token = firstParam(sp.token) ?? "";
  return (
    <>
      <h1 className="text-xl font-bold">{type === "recovery" ? "Choose a new password" : "Confirm your email"}</h1>
      <p className="mb-6 mt-1 text-sm text-muted">{type === "recovery" ? "You'll be signed in straight away." : "Choose a password to finish setting up your account."}</p>
      {token ? <SetPasswordForm type={type} token={token} next={safeNext(firstParam(sp.next), "") || undefined} /> : <Notice tone="warning">This link isn&apos;t complete. Please open it again from the email, or <Link href="/account/forgot-password" className="font-semibold text-brand">request a new one</Link>.</Notice>}
    </>
  );
}
