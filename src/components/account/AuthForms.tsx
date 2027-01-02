"use client";

import Link from "next/link";
import { registerMember, requestPasswordReset, setPassword, signInAccount } from "@/app/actions/account";
import { ConsentField, ConsentText, MarketingChoice } from "@/components/forms/ConsentFields";
import { CONSENT } from "@/lib/consent";
import type { Invited } from "@/lib/application-invite";
import { isWorkEmail } from "@/lib/utils";
import { GENDERS } from "@/lib/rewards/config";
import { ActionForm, SubmitButton, SelectField, SuccessPanel, TextField } from "@/components/forms/FormKit";

export function SignInForm({ area, next }: { area: "member" | "vendor"; next?: string }) {
  return (
    <ActionForm action={signInAccount.bind(null, area)} spamProtection={false} resetOnSuccess={false} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <TextField name="email" type="email" label="Email" required autoComplete="username" />
      <TextField name="password" type="password" label="Password" required autoComplete="current-password" />
      <SubmitButton pendingLabel="Signing in…" className="w-full">Sign in</SubmitButton>
      <p className="text-center text-sm"><Link href="/account/forgot-password" className="font-medium text-muted hover:text-brand">Forgot password?</Link></p>
      {area === "member" && <p className="text-center text-sm text-muted">Joined but didn&apos;t get our email? <Link href="/account/forgot-password" className="font-semibold text-brand hover:underline">Send me a new link</Link></p>}
    </ActionForm>
  );
}

type RegisterProps = { referralCode?: string; programme: string; next?: string; /** Set for people who can't share an official address. */ access?: boolean; /** Whether the account can hold a second address. */ personalEmail?: boolean; /** Where people without an official address go. Set when a work email is a must, and then the personal one is too. */ noWorkEmailHref?: string; /** Answers from an earlier application. Consent is never filled in. */ known?: Invited };
export function RegisterForm({ referralCode, programme, next, access, personalEmail, noWorkEmailHref, known }: RegisterProps) {
  return (
    <ActionForm
      action={registerMember.bind(null, access ? "access" : "work")}
      className="space-y-5"
      success={(state) => (
        <SuccessPanel title="Check your inbox" action={<SendAgain email={String(state.data?.email ?? "")} personalHref={noWorkEmailHref} />}>
          <p>We&apos;ve sent an email to <strong className="text-ink">{String(state.data?.email ?? "")}</strong>. Open the link in it to confirm your address and choose a password.{access && " Our team looks at your request after that, and emails you."}</p>
        </SuccessPanel>
      )}
    >
      {next && <input type="hidden" name="next" value={next} />}
      <TextField name="fullName" label="Full name" required autoComplete="name" defaultValue={known?.fullName} />
      {access
        ? <TextField name="email" type="email" label="Personal email" required autoComplete="email" defaultValue={known && !isWorkEmail(known.email) ? known.email : undefined} hint="You'll sign in with this address." />
        : (
          <div>
            <TextField name="email" type="email" label="Official work email" required autoComplete="email" defaultValue={known && (!noWorkEmailHref || isWorkEmail(known.email)) ? known.email : undefined} hint="Use the address you register for events with." />
            {/* Outside the field, because an error takes the place of its hint and that is when this is needed. */}
            {noWorkEmailHref && <p className="mt-1.5 text-sm text-muted">Don&apos;t have a work email? <Link href={noWorkEmailHref} className="font-semibold text-brand hover:underline">Use your personal email instead</Link></p>}
          </div>
        )}
      {personalEmail && !access && (
        <TextField name="personalEmail" type="email" label="Personal email" required={Boolean(noWorkEmailHref)} autoComplete="off" defaultValue={known && !isWorkEmail(known.email) ? known.email : undefined} hint={<>Keeps your account and points when you change jobs. <ConsentText linkClassName="underline">{CONSENT.personalEmail}</ConsentText></>} />
      )}
      <TextField name="phone" type="tel" label="Phone number" required autoComplete="tel" placeholder="+91" defaultValue={known?.phone} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="company" label="Company" required autoComplete="organization" defaultValue={known?.company} />
        <TextField name="designation" label="Designation" required autoComplete="organization-title" defaultValue={known?.designation} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="city" label="City" required autoComplete="address-level2" defaultValue={known?.city} hint="Helps us plan events near you." />
        <SelectField name="gender" label="Gender" placeholder="Prefer not to say" options={[...GENDERS]} hint={<ConsentText linkClassName="underline">{CONSENT.gender}</ConsentText>} />
      </div>
      {access && <TextField name="linkedinUrl" label="LinkedIn profile" required defaultValue={known?.linkedinUrl} placeholder="https://linkedin.com/in/your-name" hint="Our team uses it to confirm your role and company." />}
      <TextField name="referralCode" label="Referral code" defaultValue={referralCode} maxLength={12} autoComplete="off" />
      <MarketingChoice />
      <ConsentField text={(access ? CONSENT.access : CONSENT.account)(programme)} />
      <SubmitButton pendingLabel="Sending…" className="w-full">{access ? "Request access" : "Create account"}</SubmitButton>
    </ActionForm>
  );
}

/** Shown after signing up, because office mail filters sometimes hold the email back. */
function SendAgain({ email, personalHref }: { email: string; personalHref?: string }) {
  return (
    <div className="border-t border-line pt-5 text-sm leading-6 text-ink-soft">
      <p className="mb-4">Nothing after a few minutes? Check your spam folder.{personalHref && " Some office mail systems block new senders, so you can also join with your personal email."}</p>
      <ActionForm action={requestPasswordReset}>
        <input type="hidden" name="email" value={email} />
        <SubmitButton pendingLabel="Sending…" variant="dark">Send the email again</SubmitButton>
      </ActionForm>
      {personalHref && <p className="mt-4"><Link href={personalHref} className="font-semibold text-brand hover:underline">Use my personal email instead</Link></p>}
    </div>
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
