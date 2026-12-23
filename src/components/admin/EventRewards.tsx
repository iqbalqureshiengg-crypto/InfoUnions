import { Panel } from "./AdminUI";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { importAttendance, saveEventRule } from "@/app/admin/actions/rewards";
import { quizChoices } from "@/lib/admin/quizzes";
import { AUDIENCE_LEVELS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createSessionClient } from "@/lib/supabase/server";

/** Reward settings and attendance import, shown under an event's registrations once the programme is on. */
export async function EventRewards({ eventId, format, canEdit }: { eventId: string; format: string; canEdit: boolean }) {
  const config = await getRewardsConfig();
  if (!config?.settings.programme_enabled) return null;
  const [{ data: rule }, choices] = await Promise.all([
    (await createSessionClient()).from("event_reward_rules").select("*").eq("event_id", eventId).maybeSingle(),
    canEdit ? quizChoices() : { campaigns: [] },
  ]);
  const virtual = format !== "physical";
  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      {canEdit && (
        <Panel title="Rewards for this event">
          <ActionForm action={saveEventRule.bind(null, eventId)} spamProtection={false} resetOnSuccess={false} className="space-y-4">
            <CheckboxField name="enabled" label="Members earn points for attending" defaultChecked={rule?.enabled} />
            <SelectField name="audience_level" label="Who the event is for" required defaultValue={rule?.audience_level} options={AUDIENCE_LEVELS.map((a) => ({ ...a }))} hint="Sets the points, using Rules & Settings." />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="points_override" type="number" min={1} label="Different points" defaultValue={rule?.points_override ?? ""} hint="Empty uses the standard points." />
              {virtual && <TextField name="min_minutes" type="number" min={0} label="Minimum minutes online" defaultValue={rule?.min_minutes ?? ""} hint={`Empty means ${config.settings.virtual_min_minutes}.`} />}
            </div>
            <SelectField name="campaign_id" label="Points paid for by a sponsor" defaultValue={rule?.campaign_id ?? ""} options={choices.campaigns} placeholder="No" />
            <CheckboxField name="requires_approval" label="A team member approves each attendance before points are added" defaultChecked={rule?.requires_approval} />
            <SubmitButton variant="dark" pendingLabel="Saving…">Save</SubmitButton>
          </ActionForm>
        </Panel>
      )}
      {virtual && (
        <Panel title="Import online attendance">
          <p className="mb-4 text-sm text-muted">Paste the email and minutes columns from your webinar tool&apos;s attendance report. If someone joined more than once, their minutes are added up.</p>
          <ActionForm action={importAttendance.bind(null, eventId)} spamProtection={false} className="space-y-4">
            <TextAreaField name="rows" label="Attendance" required rows={7} placeholder={"name@company.com, 45\nother@company.com, 62"} />
            <SubmitButton variant="dark" pendingLabel="Importing…">Import attendance</SubmitButton>
          </ActionForm>
        </Panel>
      )}
    </div>
  );
}
