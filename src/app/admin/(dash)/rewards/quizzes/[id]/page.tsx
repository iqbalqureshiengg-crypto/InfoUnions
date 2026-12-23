import { notFound } from "next/navigation";
import { AdminHeader, Panel, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { QuestionForm, QuizSettingsForm } from "@/components/admin/QuizForms";
import { ActionButton } from "@/components/admin/RewardsUI";
import { deleteQuestion, selectWinners, setQuizStatus } from "@/app/admin/actions/rewards";
import { quizChoices, quizState } from "@/lib/admin/quizzes";
import { requireAdminPage } from "@/lib/auth";
import { outcomeText } from "@/lib/rewards/config";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Quiz" };

export default async function QuizAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("rewards_quizzes");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const [{ data: quiz }, { data: questions }, { data: attempts }, { data: winners }, choices] = await Promise.all([
    db.from("quizzes").select("*").eq("id", id).maybeSingle(),
    db.from("quiz_questions").select("*").eq("quiz_id", id).order("position"),
    db.from("quiz_attempts").select("id, score, total, duration_ms, timed_out, submitted_at, member:members(full_name, company)").eq("quiz_id", id).not("submitted_at", "is", null).order("score", { ascending: false }).order("duration_ms").limit(50),
    db.from("quiz_winners").select("rank, outcome, member:members(full_name, company, email)").eq("quiz_id", id).order("rank"),
    quizChoices(),
  ]);
  if (!quiz) notFound();
  const st = quizState(quiz);
  const locked = quiz.status !== "draft";
  const editable = quiz.status === "draft" || quiz.status === "published";
  return (
    <>
      <AdminHeader back={{ href: "/admin/rewards/quizzes", label: "Quizzes" }} title={quiz.title} description={`${formatDateTime(quiz.opens_at)} to ${formatDateTime(quiz.closes_at)}`} actions={<StatusPill status={st.pill} label={st.label} />} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          {!!winners?.length && (
            <Panel title="Winners"><ol className="space-y-2 text-sm">{winners.map((w) => <li key={w.rank}>{w.rank}. <strong>{w.member?.full_name}</strong>, {w.member?.company} <span className="text-muted">{w.member?.email} · {outcomeText(w.outcome)}</span></li>)}</ol></Panel>
          )}
          <Panel title={`Questions (${questions?.length ?? 0})`}>
            <ol className="divide-y divide-line">
              {questions?.map((q, i) => (
                <li key={q.id} className="py-4 first:pt-0">
                  <p className="text-sm font-semibold">{i + 1}. {q.question}</p>
                  <ul className="mt-1 text-sm text-muted">{q.options.map((o, n) => <li key={n} className={n === q.correct_index ? "font-semibold text-ink" : ""}>{o}{n === q.correct_index && " (correct)"}</li>)}</ul>
                  {!locked && (
                    <div className="mt-3 flex flex-wrap items-start gap-4">
                      <details className="min-w-0 flex-1"><summary className="cursor-pointer text-sm font-semibold text-brand">Edit</summary><div className="mt-3"><QuestionForm quizId={id} question={q} /></div></details>
                      <ActionButton action={deleteQuestion.bind(null, id, q.id)}>Remove</ActionButton>
                    </div>
                  )}
                </li>
              ))}
            </ol>
            {!locked ? <div className="border-t border-line pt-5"><h3 className="mb-3 font-semibold">Add a question</h3><QuestionForm quizId={id} /></div> : <p className="text-sm text-muted">Questions can only be changed while the quiz is a draft.</p>}
          </Panel>
          {!!attempts?.length && (
            <div><h2 className="mb-3 font-bold">Top results</h2>
              <Table head={["Member", "Score", "Time", "Submitted"]}>
                {attempts.map((a) => <tr key={a.id}><Td><strong>{a.member?.full_name}</strong><br /><span className="text-xs text-muted">{a.member?.company}</span></Td><Td className="tabular-nums">{a.score}/{a.total}</Td><Td className="tabular-nums">{((a.duration_ms ?? 0) / 1000).toFixed(1)} s{a.timed_out && " (too late)"}</Td><Td className="whitespace-nowrap text-xs">{formatDateTime(a.submitted_at)}</Td></tr>)}
              </Table>
            </div>
          )}
        </div>
        <div className="space-y-6">
          {editable && (
            <Panel title="Status">
              <div className="space-y-4">
                {quiz.status === "draft" && <ActionButton variant="primary" action={setQuizStatus.bind(null, id, "published")}>Publish</ActionButton>}
                {st.label === "Choose winners" && <><p className="text-sm text-muted">The quiz has closed. Winners are chosen by score and your tie-break rule. Members who are also on your team can&apos;t win.</p><ActionButton variant="primary" action={selectWinners.bind(null, id)}>Announce winners</ActionButton></>}
                {quiz.status === "published" && <ActionButton action={setQuizStatus.bind(null, id, "draft")}>Back to draft</ActionButton>}
                {quiz.status === "published" && <ActionButton action={setQuizStatus.bind(null, id, "cancelled")}>Cancel quiz</ActionButton>}
              </div>
            </Panel>
          )}
          {editable && <Panel title="Settings"><QuizSettingsForm quiz={quiz} {...choices} /></Panel>}
        </div>
      </div>
    </>
  );
}
