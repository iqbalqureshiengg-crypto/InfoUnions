"use client";

import Link from "next/link";
import { registerMember, requestPasswordReset, setPassword, signInAccount } from "@/app/actions/account";
import { ActionForm, CheckboxField, SubmitButton, SuccessPanel, TextField } from "@/components/forms/FormKit";

export function SignInForm({ area, next }: { area: "member" | "vendor"; next?: string }) {
  return (
    <ActionForm action={signInAccount.bind(null, area)} spamProtection={false} resetOnSuccess={false} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <TextField name="email" type="email" label="Email" required autoComplete="username" />
      <TextField name="password" type="password" label="Password" required autoComplete="current-password" />
      <SubmitButton pendingLabel="Signing in…" className="w-full">Sign in</SubmitButton>
      <p className="text-center text-sm"><Link href="/account/forgot-password" className="font-medium text-muted hover:text-brand">Forgot password?</Link></p>
    </ActionForm>
  );
}

export function RegisterForm({ referralCode, programme, next }: { referralCode?: string; programme: string; next?: string }) {
  return (
    <ActionForm
      action={registerMember}
      className="space-y-5"
      success={(state) => (
        <SuccessPanel title="Check your inbox">
          <p>We&apos;ve sent an email to <strong className="text-ink">{String(state.data?.email ?? "")}</strong>. Open the link in it to confirm your address and choose a password.</p>
        </SuccessPanel>
      )}
    >
      {next && <input type="hidden" name="next" value={next} />}
      <TextField name="fullName" label="Full name" required autoComplete="name" />
      <TextField name="email" type="email" label="Official work email" required autoComplete="email" hint="Use the address you register for events with." />
      <TextField name="phone" type="tel" label="Phone number" required autoComplete="tel" placeholder="+91" />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="company" label="Company" required autoComplete="organization" />
        <TextField name="designation" label="Designation" required autoComplete="organization-title" />
      </div>
      <TextField name="referralCode" label="Referral code" defaultValue={referralCode} maxLength={12} autoComplete="off" />
      <CheckboxField
        name="consent"
        label={<>I agree to the <a href="/rewards/terms" target="_blank" className="font-medium text-brand underline">{programme} terms</a> and the <a href="/privacy" target="_blank" className="font-medium text-brand underline">Privacy Policy</a>, and will follow my employer&apos;s policy on gifts and rewards.</>}
      />
      <SubmitButton pendingLabel="Creating your account…" className="w-full">Create account</SubmitButton>
    </ActionForm>
  );
}

export function ForgotPasswordForm() {
  return (
    <ActionForm action={requestPasswordReset} className="space-y-5">
      <TextField name="email" type="email" label="Email" required autoComplete="username" />
      <SubmitButton pendingLabel="Sending…" className="w-full">Send me a link</SubmitButton>
    </ActionForm>
  );
}

export function SetPasswordForm({ type, token, next }: { type: string; token: string; next?: string }) {
  return (
    <ActionForm action={setPassword} spamProtection={false} resetOnSuccess={false} className="space-y-5">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="token" value={token} />
      {next && <input type="hidden" name="next" value={next} />}
      <TextField name="password" type="password" label="New password" required autoComplete="new-password" hint="At least 10 characters. A short sentence works well." />
      <TextField name="passwordConfirm" type="password" label="Repeat the password" required autoComplete="new-password" />
      <SubmitButton pendingLabel="Saving…" className="w-full">Save and continue</SubmitButton>
    </ActionForm>
  );
}
