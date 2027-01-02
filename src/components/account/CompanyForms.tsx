"use client";

import { useState } from "react";
import { addPersonalEmail, changeCompany, confirmCompany, confirmEmailChange, requestCompanyReview, resendPersonalLink } from "@/app/actions/member";
import { ConsentField, ConsentText } from "@/components/forms/ConsentFields";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { CONSENT } from "@/lib/consent";

const Password = () => <TextField name="password" type="password" label="Your password" required autoComplete="current-password" hint="So nobody else can change this." />;

export function ConfirmCompanyForm() {
  return <ActionForm action={confirmCompany} spamProtection={false}><SubmitButton pendingLabel="Saving…">Yes, I do</SubmitButton></ActionForm>;
}

export function ResendPersonalLink() {
  return <ActionForm action={resendPersonalLink} spamProtection={false}><SubmitButton variant="dark" pendingLabel="Sending…">Send the link again</SubmitButton></ActionForm>;
}

export function PersonalEmailForm({ replacing }: { replacing?: boolean }) {
  return (
    <ActionForm action={addPersonalEmail} spamProtection={false} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="email" type="email" label={replacing ? "New personal email" : "Personal email"} required autoComplete="email" />
        <Password />
      </div>
      <p className="text-xs leading-5 text-muted"><ConsentText linkClassName="underline">{CONSENT.personalEmail}</ConsentText></p>
      <SubmitButton variant="dark" pendingLabel="Sending…">Send me a link</SubmitButton>
    </ActionForm>
  );
}

/** `canAskTeam` is false until there is a personal address, because the official one is about to stop working. */
export function ChangeCompanyForm({ linkedin, designation, canAskTeam }: { linkedin?: string | null; designation?: string | null; canAskTeam: boolean }) {
  const [byTeam, setByTeam] = useState(false);
  const options = [[false, "I have a new official email"], [true, "I can't share an official email"]] as const;
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="sr-only">How should we confirm your new company?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map(([value, label]) => (
            <label key={label} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line bg-white px-3.5 text-sm hover:border-ink/40 has-[:checked]:border-ink has-[:checked]:bg-paper">
              <input type="radio" name="route" checked={byTeam === value} onChange={() => setByTeam(value)} className="h-4 w-4 shrink-0 accent-[#C61000]" /> {label}
            </label>
          ))}
        </div>
      </fieldset>
      {byTeam && !canAskTeam ? (
        <p className="rounded-lg bg-paper px-4 py-3 text-sm text-ink-soft">First <a href="#personal" className="font-semibold text-brand">add a personal email</a> and confirm it. You&apos;ll sign in with it afterwards.</p>
      ) : (
        <ActionForm key={String(byTeam)} action={byTeam ? requestCompanyReview : changeCompany} spamProtection={false} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="company" label="New company" required autoComplete="organization" />
            <TextField name="designation" label="Designation" required defaultValue={designation ?? ""} autoComplete="organization-title" />
            {byTeam
              ? <TextField name="linkedinUrl" label="LinkedIn profile" required defaultValue={linkedin ?? ""} placeholder="https://linkedin.com/in/your-name" hint="It should already show your new company." />
              : <TextField name="email" type="email" label="New official email" required autoComplete="email" hint="We'll send a link to it." />}
            <Password />
          </div>
          {byTeam && <><TextAreaField name="note" label="Anything our team should know" rows={2} /><ConsentField text={CONSENT.companyCheck} /></>}
          <SubmitButton pendingLabel="Sending…">{byTeam ? "Send for approval" : "Send me a link"}</SubmitButton>
        </ActionForm>
      )}
    </div>
  );
}

/** For someone waiting for approval who finds they can share an official address after all. */
export function OfficialEmailForm({ company, designation }: { company?: string | null; designation?: string | null }) {
  return (
    <ActionForm action={changeCompany} spamProtection={false} className="space-y-5">
      <input type="hidden" name="company" value={company ?? ""} />
      <input type="hidden" name="designation" value={designation ?? ""} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="email" type="email" label="Official work email" required autoComplete="email" />
        <Password />
      </div>
      <SubmitButton variant="dark" pendingLabel="Sending…">Send me a link</SubmitButton>
    </ActionForm>
  );
}

export function ConfirmEmailForm({ token }: { token: string }) {
  return <ActionForm action={confirmEmailChange.bind(null, token)} spamProtection={false}><SubmitButton pendingLabel="Confirming…">Confirm this address</SubmitButton></ActionForm>;
}
