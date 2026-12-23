import Link from "next/link";
import { AdminHeader, Panel, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { QuizSettingsForm } from "@/components/admin/QuizForms";
import { quizChoices, quizState } from "@/lib/admin/quizzes";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Quizzes" };

export default async function QuizzesAdmin() {
  await requireAdminPage("rewards_quizzes");
  const db = await createSessionClient();
  const [{ data }, choices] = await Promise.all([
    db.from("quizzes").select("id, title, kind, status, opens_at, closes_at, quiz_questions(count), quiz_attempts(count)").order("opens_at", { ascending: false }).limit(200),
    quizChoices(),
  ]);
  return (
    <>
      <AdminHeader title="Quizzes" description="Create a draft, add questions, publish it, then announce the winners after it closes." />
      <Table head={["Quiz", "Opens", "Closes", "Questions", "Taken", "Status"]} empty={!data?.length}>
        {data?.map((q) => {
          const st = quizState(q);
          return (
            <tr key={q.id} className="hover:bg-paper/50">
              <Td><Link href={`/admin/rewards/quizzes/${q.id}`} className="font-semibold text-brand hover:underline">{q.title}</Link><br /><span className="text-xs text-muted">{q.kind === "sponsored" ? "Sponsored" : "Daily"}</span></Td>
              <Td className="whitespace-nowrap text-xs">{formatDateTime(q.opens_at)}</Td>
              <Td className="whitespace-nowrap text-xs">{formatDateTime(q.closes_at)}</Td>
              <Td className="tabular-nums">{q.quiz_questions[0]?.count ?? 0}</Td>
              <Td className="tabular-nums">{q.quiz_attempts[0]?.count ?? 0}</Td>
              <Td><StatusPill status={st.pill} label={st.label} /></Td>
            </tr>
          );
        })}
      </Table>
      <Panel title="New quiz" className="mt-6"><QuizSettingsForm {...choices} /></Panel>
    </>
  );
}
