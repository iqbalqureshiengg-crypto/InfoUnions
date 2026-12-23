"use client";

import { subscribeToNewsletter } from "@/app/actions/public-forms";
import { CONSENT } from "@/lib/consent";
import { ConsentText } from "./ConsentFields";
import { ActionForm, SubmitButton, useFieldError } from "./FormKit";

function EmailInput({ dark }: { dark?: boolean }) {
  const error = useFieldError("email");
  return (
    <div className="flex-1">
      <label htmlFor="newsletter-email" className="sr-only">
        Work email
      </label>
      <input
        id="newsletter-email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Your work email"
        aria-invalid={Boolean(error)}
        className={
          dark
            ? "w-full rounded-md border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-white/50 focus:border-white focus:outline-none"
            : "w-full rounded-md border border-line bg-white px-4 py-3 text-ink placeholder:text-muted focus:border-ink focus:outline-none"
        }
      />
      {error && <p className={dark ? "mt-1.5 text-xs text-white" : "mt-1.5 text-xs text-brand"}>{error}</p>}
    </div>
  );
}

export function NewsletterForm({ source = "website", dark }: { source?: string; dark?: boolean }) {
  return (
    <ActionForm action={subscribeToNewsletter} className="w-full">
      <input type="hidden" name="source" value={source} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <EmailInput dark={dark} />
        <SubmitButton pendingLabel="Subscribing…" className="py-3" variant={dark ? "dark" : "primary"}>
          Subscribe
        </SubmitButton>
      </div>
      <p className={dark ? "mt-3 text-xs text-white/50" : "mt-3 text-xs text-muted"}>
        <ConsentText linkClassName="underline">{CONSENT.newsletter}</ConsentText>
      </p>
    </ActionForm>
  );
}
