import Link from "next/link";
import { ForgotPasswordForm } from "@/components/account/AuthForms";

export const metadata = { title: "Forgot password" };

export default function ForgotPassword() {
  return (
    <>
      <h1 className="text-xl font-bold">Get a new link</h1>
      <p className="mb-6 mt-1 text-sm text-muted">For when you forgot your password, or our first email never arrived. Enter the email you joined with. Not joined yet? <Link href="/account/register" className="font-semibold text-brand">Create a free account</Link></p>
      <ForgotPasswordForm />
      <p className="mt-6 rounded-lg bg-paper px-4 py-3 text-sm leading-6 text-ink-soft"><strong className="text-ink">Left your company and can&apos;t open that inbox?</strong> If you remember your password, <Link href="/account/login" className="font-semibold text-brand">sign in</Link> with your old email as usual and change your email there. If not, <Link href="/contact" className="font-semibold text-brand">contact us</Link> and we&apos;ll move your account to your new email. You keep your points and history.</p>
      <p className="mt-6 text-center text-sm"><Link href="/account/login" className="font-medium text-muted hover:text-brand">Back to sign in</Link></p>
    </>
  );
}
