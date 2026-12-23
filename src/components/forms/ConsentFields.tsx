"use client";

import { MARKETING } from "@/lib/consent";
import { CheckboxField, useFieldError } from "./FormKit";

/** Shows consent wording from lib/consent.ts, turning [label](/path) into links. */
export function ConsentText({ children, linkClassName = "font-medium text-brand underline" }: { children: string; linkClassName?: string }) {
  return children.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return link ? <a key={i} href={link[2]} target="_blank" className={linkClassName}>{link[1]}</a> : part;
  });
}

export function ConsentField({ text }: { text: string }) {
  return <CheckboxField name="consent" label={<ConsentText>{text}</ConsentText>} />;
}

/** The yes-or-no question about being contacted. Nothing is selected unless the member has answered before. */
export function MarketingChoice({ answer, showQuestion = true }: { answer?: boolean | null; showQuestion?: boolean }) {
  const error = useFieldError("marketing");
  return (
    <fieldset aria-describedby="marketing-detail">
      <legend className={showQuestion ? "text-sm font-medium text-ink" : "sr-only"}>{MARKETING.question}<span className="ml-0.5 text-brand" aria-hidden>*</span></legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {([["yes", MARKETING.yes, true], ["no", MARKETING.no, false]] as const).map(([value, label, v]) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line bg-white px-3.5 text-sm hover:border-ink/40 has-[:checked]:border-ink has-[:checked]:bg-paper">
            <input type="radio" name="marketing" value={value} defaultChecked={answer === v} required className="h-4 w-4 shrink-0 accent-[#C61000]" /> {label}
          </label>
        ))}
      </div>
      {error && <p role="alert" className="mt-1.5 text-xs font-medium text-brand">{error}</p>}
      <p id="marketing-detail" className="mt-2 text-xs leading-5 text-muted"><ConsentText linkClassName="underline">{MARKETING.detail}</ConsentText></p>
    </fieldset>
  );
}
