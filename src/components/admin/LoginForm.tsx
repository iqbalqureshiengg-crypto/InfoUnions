"use client";

import { signIn } from "@/app/admin/actions/auth";
import { ActionForm, SubmitButton, TextField } from "@/components/forms/FormKit";

export function LoginForm() {
  return (
    <ActionForm action={signIn} spamProtection={false} resetOnSuccess={false} className="space-y-5">
      <TextField name="email" type="email" label="Email" required autoComplete="username" />
      <TextField name="password" type="password" label="Password" required autoComplete="current-password" />
      <SubmitButton pendingLabel="Signing in…" variant="dark" className="w-full">Sign in</SubmitButton>
    </ActionForm>
  );
}
