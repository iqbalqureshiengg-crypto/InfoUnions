import Link from "next/link";
import { ForgotPasswordForm } from "@/components/account/AuthForms";

export const metadata = { title: "Forgot password" };

export default function ForgotPassword() {
  return (
    <>
      <h1 className="text-xl font-bold">Get a new link</h1>
      <p className="mb-6 mt-1 text-sm text-muted">For when you forgot your password, or our first email never arrived. Enter the email you joined with. Not joined yet? <Link href="/account/register" className="font-semibold text-brand">Create a free account</Link></p>
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm"><Link href="/account/login" className="font-medium text-muted hover:text-brand">Back to sign in</Link></p>
    </>
  );
}
