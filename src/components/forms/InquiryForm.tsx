"use client";

import { useEffect, useRef, useState } from "react";
import { Send, X, ShieldCheck } from "lucide-react";
import { MemberPrefill } from "@/components/account/MemberPrefill";
import { submitInquiry } from "@/app/actions/public-forms";
import { BUDGET_OPTIONS, TIMELINE_OPTIONS } from "@/lib/constants";
import { outcomeText, REWARDS } from "@/lib/rewards/config";
import { ActionForm, CheckboxField, SelectField, SubmitButton, SuccessPanel, TextAreaField, TextField } from "./FormKit";

type Props = {
  vendorId: string;
  vendorName: string;
  suggestions: string[];
  isSample?: boolean;
};

export function InquiryForm({ vendorId, vendorName, suggestions }: Props) {
  return (
    <ActionForm
      action={submitInquiry}
      success={(state) => (
        <SuccessPanel title="Your inquiry has been submitted">
          <p>
            Thank you. Your reference number is{" "}
            <strong className="font-display text-base text-ink">{String(state.data?.reference ?? "")}</strong>.
          </p>
          <p className="mt-2">
            The InfoUnions team will review your requirement and, where appropriate, connect you with {vendorName}. Your contact
            details are not shared with the vendor until our team has reviewed the inquiry.
          </p>
          <p className="mt-2 text-muted">
            {state.data?.emailSent
              ? "A confirmation email has been sent to your work email."
              : "Please note your reference number. We weren't able to send a confirmation email this time."}
          </p>
          {state.data?.reward === "eligible" && <p className="mt-2">If the vendor confirms your enquiry is genuine and relevant, you&apos;ll earn {REWARDS.currency}. <a href="/account/enquiries" className="font-medium text-brand underline">Follow it in your account</a>.</p>}
          {typeof state.data?.reward === "string" && state.data.reward !== "eligible" && <p className="mt-2 text-muted">This enquiry can&apos;t earn {REWARDS.currency}: {outcomeText(state.data.reward).toLowerCase()}. It will be handled as usual.</p>}
        </SuccessPanel>
      )}
      className="space-y-5"
    >
      <MemberPrefill />
      <input type="hidden" name="vendorId" value={vendorId} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="name" />
        <TextField name="email" type="email" label="Official work email" required autoComplete="email" hint="Please use your company email address." />
        <TextField name="phone" type="tel" label="Phone number" required autoComplete="tel" placeholder="+91" />
        <TextField name="company" label="Company name" required autoComplete="organization" />
        <TextField name="designation" label="Job designation" required autoComplete="organization-title" placeholder="e.g. CISO" />
        <div>
          <TextField name="solutionRequired" label="Technology solution required" required list="inquiry-solutions" placeholder="e.g. Cloud Security" />
          <datalist id="inquiry-solutions">
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
      </div>
      <TextAreaField
        name="requirement"
        label="Requirement description"
        required
        rows={5}
        placeholder="Briefly describe your requirement, current environment and what you'd like to achieve."
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField name="budget" label="Estimated budget" options={BUDGET_OPTIONS.map((v) => ({ value: v, label: v }))} />
        <SelectField name="timeline" label="Expected implementation timeline" options={TIMELINE_OPTIONS.map((v) => ({ value: v, label: v }))} />
      </div>
      <CheckboxField
        name="consent"
        label={
          <>
            I agree that InfoUnions may store this inquiry and, after review, share my contact details and requirement with {vendorName} so
            they can respond. See our <a href="/privacy" target="_blank" className="font-medium text-brand underline">Privacy Policy</a>.
          </>
        }
      />
      <div className="flex flex-col-reverse items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
        <p className="flex items-center gap-2 text-xs text-muted">
          <ShieldCheck className="h-4 w-4 text-brand" /> Your details stay private until our team reviews the inquiry.
        </p>
        <SubmitButton pendingLabel="Submitting…">
          <Send className="h-4 w-4" /> Submit Inquiry
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

/** The prominent "SEND BUSINESS INQUIRY" button that opens the form in a dialog. */
export function InquiryDialog({ autoOpenFromHash = false, ...props }: Props & { buttonClassName?: string; label?: string; autoOpenFromHash?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    // Vendor cards link to #send-inquiry, which opens the dialog straight away.
    if (autoOpenFromHash && window.location.hash === "#send-inquiry") dialogRef.current?.showModal();
  }, [autoOpenFromHash]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFormKey((k) => k + 1);
          dialogRef.current?.showModal();
        }}
        className={
          props.buttonClassName ??
          "inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand px-6 py-4 text-sm font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-brand-dark"
        }
      >
        <Send className="h-4 w-4" /> {props.label ?? "Send Business Inquiry"}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="inquiry-title"
        className="m-auto w-[min(760px,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-ink/70 backdrop:backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-white px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Business inquiry</p>
            <h2 id="inquiry-title" className="mt-1 text-xl font-bold">
              Connect with {props.vendorName}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-md p-2 text-muted hover:bg-paper hover:text-ink"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-6 sm:px-8">
          <InquiryForm key={formKey} {...props} />
        </div>
      </dialog>
    </>
  );
}
