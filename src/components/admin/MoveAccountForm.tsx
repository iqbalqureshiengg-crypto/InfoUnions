"use client";

import { useState } from "react";
import { sendAccountMove } from "@/app/admin/actions/rewards";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";

/** `personalOnly`: they already have a personal address, and password links go there, so that is the one to replace. */
export function MoveAccountForm({ memberId, designation, personalOnly }: { memberId: string; designation: string | null; personalOnly: boolean }) {
  const [work, setWork] = useState(false);
  const options = [[false, "Personal email"], [true, "New official email"]] as const;
  return (
    <ActionForm action={sendAccountMove.bind(null, memberId)} spamProtection={false} className="space-y-4">
      <input type="hidden" name="kind" value={work ? "work_email" : "personal_email"} />
      {!personalOnly && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold">Move the account to their</legend>
          {options.map(([value, label]) => (
            <label key={label} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input type="radio" name="route" checked={work === value} onChange={() => setWork(value)} className="h-4 w-4 accent-[#C61000]" /> {label}
            </label>
          ))}
        </fieldset>
      )}
      <TextField key={String(work)} name="email" type="email" label={work ? "New official email" : "Personal email"} required autoComplete="off" />
      {work && <><TextField name="company" label="New company" required autoComplete="off" /><TextField name="designation" label="Designation" required defaultValue={designation ?? ""} autoComplete="off" /></>}
      <TextAreaField name="note" label="How you checked it is them" required rows={2} hint="Saved in the log with your name." />
      <SubmitButton variant="dark" pendingLabel="Sending…">Send the link</SubmitButton>
    </ActionForm>
  );
}
