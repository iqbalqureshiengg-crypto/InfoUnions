"use client";

import { useState } from "react";
import { TextField, useFieldError } from "@/components/forms/FormKit";

/** The member's times to pick from. Another time is possible when none of them works. */
export function ChooseTime({ times }: { times: { value: string; label: string }[] }) {
  const [choice, setChoice] = useState("");
  const error = useFieldError("time");
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="text-sm font-medium">Choose one of the member&apos;s times</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {[...times, { value: "other", label: "None of these work" }].map((t) => (
            <label key={t.value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-4 text-sm has-[:checked]:border-ink">
              <input type="radio" name="time" value={t.value} required checked={choice === t.value} onChange={() => setChoice(t.value)} className="h-4 w-4 accent-[#C61000]" /> {t.label}
            </label>
          ))}
        </div>
        {error && <p role="alert" className="mt-1.5 text-sm text-brand">{error}</p>}
      </fieldset>
      {choice === "other" && <TextField name="scheduledAt" type="datetime-local" label="Another date and time (IST)" required className="max-w-xs" />}
    </div>
  );
}
