import { AdminHeader, Panel, StatusPill } from "@/components/admin/AdminUI";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextField } from "@/components/forms/FormKit";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/constants";
import { addTeamMember, updateTeamMember } from "@/app/admin/actions/settings";

export const metadata = { title: "Team & roles" };

export default async function TeamPage() {
  const me = await requireAdminPage("team");
  const db = await createSessionClient();
  const { data } = await db.from("admin_users").select("*").order("created_at");
  const roleOptions = ADMIN_ROLES.map((r) => ({ value: r.value, label: r.label }));
  return (
    <>
      <AdminHeader title="Team & roles" description="Control who can sign in to the dashboard and what they can access." />
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        {ADMIN_ROLES.map((r) => (
          <div key={r.value} className="rounded-xl border border-line bg-white p-4 text-sm"><p className="font-semibold">{r.label}</p><p className="mt-1 text-muted">{r.description}</p></div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          {(data ?? []).map((m) => (
            <details key={m.id} className="rounded-xl border border-line bg-white">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4">
                <span><strong>{m.full_name || m.email}</strong> <span className="text-sm text-muted">{m.email}{m.id === me.id && " (you)"}</span></span>
                <span className="flex gap-2"><StatusPill status="qualified" label={ADMIN_ROLES.find((r) => r.value === m.role)?.label} />{!m.is_active && <StatusPill status="cancelled" label="Inactive" />}</span>
              </summary>
              <div className="border-t border-line p-5">
                <ActionForm action={updateTeamMember.bind(null, m.id)} spamProtection={false} resetOnSuccess={false} className="grid gap-4 sm:grid-cols-2">
                  <TextField name="fullName" label="Name" defaultValue={m.full_name ?? ""} />
                  <SelectField name="role" label="Role" required defaultValue={m.role} options={roleOptions} placeholder="Select" />
                  <CheckboxField name="isActive" label="Active (can sign in)" defaultChecked={m.is_active} />
                  <div><SubmitButton variant="dark">Save</SubmitButton></div>
                </ActionForm>
              </div>
            </details>
          ))}
        </div>
        <Panel title="Add team member">
          <ActionForm action={addTeamMember} spamProtection={false} className="space-y-4">
            <TextField name="fullName" label="Full name" />
            <TextField name="email" type="email" label="Email" required />
            <SelectField name="role" label="Role" required options={roleOptions} />
            <TextField name="password" type="password" label="Temporary password" required hint="At least 12 characters. Share it privately." autoComplete="new-password" />
            <SubmitButton variant="dark">Create login</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
