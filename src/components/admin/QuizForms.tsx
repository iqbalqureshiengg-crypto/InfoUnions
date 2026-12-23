import { ActionForm, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { saveQuestion, saveQuiz } from "@/app/admin/actions/rewards";
import { isoToIstInput } from "@/lib/admin/helpers";
import { TIE_BREAKERS } from "@/lib/rewards/config";
import type { Database } from "@/lib/supabase/database.types";

type Quiz = Database["public"]["Tables"]["quizzes"]["Row"];
type Question = Database["public"]["Tables"]["quiz_questions"]["Row"];
export type Choice = { value: string; label: string };

export function QuizSettingsForm({ quiz, campaigns, gifts }: { quiz?: Quiz; campaigns: Choice[]; gifts: Choice[] }) {
  return (
    <ActionForm action={saveQuiz.bind(null, quiz?.id ?? null)} spamProtection={false} resetOnSuccess={false} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField name="kind" label="Type" required defaultValue={quiz?.kind ?? "daily"} options={[{ value: "daily", label: "Daily quiz: winner earns points" }, { value: "sponsored", label: "Sponsored quiz: winner gets a gift" }]} />
        <TextField name="title" label="Title" required defaultValue={quiz?.title} maxLength={120} />
        <TextField name="opens_at" type="datetime-local" label="Opens (IST)" required defaultValue={isoToIstInput(quiz?.opens_at)} />
        <TextField name="closes_at" type="datetime-local" label="Closes (IST)" required defaultValue={isoToIstInput(quiz?.closes_at)} />
        <TextField name="time_limit_seconds" type="number" min={30} label="Time limit in seconds" defaultValue={quiz ? (quiz.time_limit_seconds ?? "") : 300} hint="Leave empty for no limit." />
        <TextField name="winner_count" type="number" min={1} label="Number of winners" required defaultValue={quiz?.winner_count ?? 1} />
        <TextField name="min_score_percent" type="number" min={0} max={100} label="Lowest winning score, %" required defaultValue={quiz?.min_score_percent ?? 60} />
        <SelectField name="tie_breaker" label="If scores are equal" required defaultValue={quiz?.tie_breaker ?? "fastest"} options={TIE_BREAKERS.map((t) => ({ ...t }))} />
      </div>
      <TextAreaField name="description" label="Description" rows={2} defaultValue={quiz?.description ?? ""} />
      <fieldset className="grid gap-5 rounded-lg bg-paper p-4 sm:grid-cols-2">
        <legend className="sr-only">Sponsor</legend>
        <p className="text-sm text-muted sm:col-span-2">For sponsored quizzes. The sponsor&apos;s name and logo are always shown to members. You can also choose a campaign for a daily quiz if a sponsor pays for its points.</p>
        <SelectField name="campaign_id" label="Sponsor campaign" defaultValue={quiz?.campaign_id ?? ""} options={campaigns} placeholder="None" />
        <SelectField name="gift_item_id" label="Gift" defaultValue={quiz?.gift_item_id ?? ""} options={gifts} placeholder="None" hint="Choosing one tracks stock and delivery." />
        <TextField name="prize_details" label="Prize shown to members" defaultValue={quiz?.prize_details ?? ""} className="sm:col-span-2" />
      </fieldset>
      <SubmitButton variant="dark" pendingLabel="Saving…">{quiz ? "Save quiz" : "Create draft"}</SubmitButton>
    </ActionForm>
  );
}

export function QuestionForm({ quizId, question }: { quizId: string; question?: Question }) {
  return (
    <ActionForm action={saveQuestion.bind(null, quizId, question?.id ?? null)} spamProtection={false} resetOnSuccess={!question} className="space-y-4">
      <TextAreaField name="question" label="Question" required rows={2} defaultValue={question?.question} />
      <TextAreaField name="options" label="Answers" required rows={4} defaultValue={question?.options.map((o, i) => (i === question.correct_index ? `* ${o}` : o)).join("\n")} hint="One per line, 2 to 6 answers. Put a * in front of the correct one." />
      <TextAreaField name="explanation" label="Explanation" rows={2} defaultValue={question?.explanation ?? ""} hint="Shown after winners are announced." />
      <SubmitButton variant="dark" pendingLabel="Saving…">{question ? "Save question" : "Add question"}</SubmitButton>
    </ActionForm>
  );
}
