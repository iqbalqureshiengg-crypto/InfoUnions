import { Panel, StatusPill } from "./AdminUI";
import { ActionButton } from "./RewardsUI";
import { ActionForm, SubmitButton, TextField } from "@/components/forms/FormKit";
import { saveDemoLogins, stopDemoLogins } from "@/app/admin/actions/rewards";
import { DEMO_LOGINS } from "@/lib/constants";
import { createSessionClient } from "@/lib/supabase/server";

/** Two vendor portal logins with made-up data, for showing the portal in sales meetings. */
export async function DemoLogins() {
  const { data } = await (await createSessionClient()).from("vendor_users").select("email, is_active").in("email", DEMO_LOGINS.map((d) => d.email));
  const on = Boolean(data?.some((u) => u.is_active));
  return (
    <Panel title="Demo logins for sales meetings" className="mt-6" actions={<StatusPill status={on ? "approved" : "closed"} label={on ? "On" : "Off"} />}>
      <p className="mb-4 text-sm text-muted">Show providers what the vendor portal looks like on each plan. The people, companies and numbers in it are made up, nothing can be saved or sent from it, and it never appears on the marketplace or in reports.</p>
      <dl className="mb-5 grid gap-4 text-sm sm:grid-cols-2">
        {DEMO_LOGINS.map((d) => <div key={d.email}><dt className="text-xs text-muted">{d.label}</dt><dd className="font-medium">{d.email}</dd></div>)}
      </dl>
      <ActionForm action={saveDemoLogins} spamProtection={false}>
        <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,22rem)_auto]">
          <TextField name="password" type="password" label={on ? "New password for both" : "Choose a password for both"} required autoComplete="new-password" hint="At least 10 characters. Don't use your admin password." />
          <div className="sm:pt-7"><SubmitButton variant="dark" pendingLabel="Saving…">{on ? "Change password" : "Switch on"}</SubmitButton></div>
        </div>
      </ActionForm>
      <p className="mt-4 text-sm text-muted">Sign in at <a href="/vendor-portal/login" className="font-semibold text-brand">Vendor portal</a>. Use a private window, so you stay signed in here.</p>
      {on && <div className="mt-4 border-t border-line pt-4"><ActionButton action={stopDemoLogins}>Switch off</ActionButton></div>}
    </Panel>
  );
}
