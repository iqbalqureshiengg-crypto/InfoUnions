import Link from "next/link";
import { ForgotPasswordForm } from "@/components/account/AuthForms";

export const metadata = { title: "Forgot password" };

export default function ForgotPassword() {
  return (
    <>
      <h1 className="text-xl font-bold">Forgot your password?</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm"><Link href="/account/login" className="font-medium text-muted hover:text-brand">Back to sign in</Link></p>
    </>
  );
}
