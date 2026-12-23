import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft } from "lucide-react";
import { Card, PageTitle } from "@/components/account/AccountUI";
import { QuizForm } from "@/components/account/QuizForm";
import { SponsorNote } from "@/components/account/SponsorNote";
import { Notice } from "@/components/ui/EmptyState";
import { startQuiz } from "@/app/actions/member";
import { requireMember } from "@/lib/member-auth";
import { points, TIE_BREAKERS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Quiz" };

export default async function QuizPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const member = await requireMember();
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = createServiceClient();
  const [config, { data: quiz }, { data: attempt }] = await Promise.all([
    getRewardsConfig(),
    db.from("quizzes").select("id, kind, title, description, status, opens_at, closes_at, time_limit_seconds, winner_count, min_score_percent, tie_breaker, prize_details, campaign:reward_campaigns(sponsor:sponsors(name, logo_url, website))").eq("id", id).in("status", ["published", "announced"]).maybeSingle(),
    db.from("quiz_attempts").select("started_at, submitted_at, answers, score, total, timed_out").eq("quiz_id", id).eq("member_id", member.id).maybeSingle(),
  ]);
  const now = new Date().getTime();
  if (!quiz || new Date(quiz.opens_at).getTime() > now) notFound();
  const open = quiz.status === "published" && new Date(quiz.closes_at).getTime() > now;
  const announced = quiz.status === "announced";
  const taking = open && attempt && !attempt.submitted_at;

  // Correct answers are only ever loaded after the winners are announced.
  const [{ data: questions }, { data: review }, { data: winners }] = await Promise.all([
    taking ? db.from("quiz_questions").select("id, question, options").eq("quiz_id", id).order("position") : { data: null },
    announced ? db.from("quiz_questions").select("id, question, options, correct_index, explanation").eq("quiz_id", id).order("position") : { data: null },
    announced ? db.from("quiz_winners").select("rank, member_id, transaction:reward_transactions(points), member:members(full_name, designation, company, leaderboard_visibility)").eq("quiz_id", id).order("rank") : { data: null },
  ]);
  const win = config?.activities.find((a) => a.key === "daily_quiz_win");
  const answers = (attempt?.answers ?? {}) as Record<string, number>;
  const secondsLeft = taking && quiz.time_limit_seconds ? Math.max(0, Math.round((new Date(attempt.started_at).getTime() + quiz.time_limit_seconds * 1000 - now) / 1000)) : null;

  return (
    <div className="space-y-6">
      <Link href="/account/quizzes" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ChevronLeft className="h-4 w-4" /> Quizzes</Link>
      <PageTitle title={quiz.title} description={quiz.description} />
      {quiz.campaign?.sponsor && <SponsorNote sponsor={quiz.campaign.sponsor} />}
      {error && <Notice tone="error">{error.slice(0, 200)}</Notice>}

      {!attempt && open && (
        <Card title="Before you start">
          <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-ink-soft">
            <li>You have one attempt.{quiz.time_limit_seconds ? ` The ${Math.round(quiz.time_limit_seconds / 60 * 10) / 10}-minute timer starts when you press the button and keeps running if you leave the page.` : ""}</li>
            <li>{quiz.winner_count === 1 ? "One winner is" : `${quiz.winner_count} winners are`} chosen by highest score, with at least {quiz.min_score_percent}% needed. Ties are settled by: {TIE_BREAKERS.find((t) => t.value === quiz.tie_breaker)?.label.toLowerCase()}.</li>
            <li>{quiz.kind === "sponsored" ? `The prize is supplied by the sponsor: ${quiz.prize_details ?? "see the description"}. This quiz doesn't earn points.` : win?.enabled ? `Each winner earns ${points(win.points)} points.` : "Winners are announced here."}</li>
          </ul>
          <form action={startQuiz.bind(null, quiz.id)} className="mt-6"><button className="inline-flex min-h-11 items-center rounded-md bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark">Start the quiz</button></form>
        </Card>
      )}
      {taking && <QuizForm quizId={quiz.id} questions={questions ?? []} secondsLeft={secondsLeft} />}
      {attempt?.submitted_at && (
        <Card>
          <p className="text-sm text-muted">Your score</p>
          <p className="mt-1 font-display text-4xl font-bold tabular-nums">{attempt.score}<span className="text-xl text-muted">/{attempt.total}</span></p>
          {attempt.timed_out && <p className="mt-2 text-sm text-muted">Your answers arrived after the time limit, so this attempt can&apos;t win.</p>}
          {!announced && <p className="mt-2 text-sm text-muted">Winners and correct answers appear here after the quiz closes ({formatDateTime(quiz.closes_at)}).</p>}
        </Card>
      )}
      {!open && !announced && !attempt?.submitted_at && <Notice>This quiz has closed. Winners will be announced here.</Notice>}

      {winners && (
        <Card title={winners.length === 1 ? "Winner" : "Winners"}>
          {winners.length ? (
            <ol className="space-y-3">
              {winners.map((w) => {
                const me = w.member_id === member.id;
                const named = w.member?.leaderboard_visibility === "named";
                return (
                  <li key={w.rank} className={cn("flex items-center justify-between gap-4 rounded-xl p-4", me ? "bg-ink text-white" : "bg-paper")}>
                    <span><span className="font-semibold">{me ? "You" : named ? w.member?.full_name : "Community member"}</span>{!me && named && <span className="block text-xs text-muted">{[w.member?.designation, w.member?.company].filter(Boolean).join(", ")}</span>}</span>
                    <span className="font-display text-sm font-bold">{w.transaction ? `+${points(w.transaction.points)}` : quiz.kind === "sponsored" ? "Gift" : ""}</span>
                  </li>
                );
              })}
            </ol>
          ) : <p className="text-sm text-muted">Nobody reached the minimum score this time.</p>}
        </Card>
      )}
      {review && (
        <Card title="Answers">
          <ol className="space-y-6">
            {review.map((q, i) => (
              <li key={q.id}>
                <p className="font-semibold">{i + 1}. {q.question}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {q.options.map((o, n) => <li key={n} className={cn("flex items-center gap-2", n === q.correct_index ? "font-semibold text-ink" : "text-muted")}>{n === q.correct_index ? <Check className="h-4 w-4 text-brand" aria-label="Correct answer" /> : <span className="w-4" />}{o}{attempt?.submitted_at && answers[q.id] === n && <span className="text-xs font-normal text-muted">(your answer)</span>}</li>)}
                </ul>
                {q.explanation && <p className="mt-2 text-sm leading-6 text-ink-soft">{q.explanation}</p>}
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}
