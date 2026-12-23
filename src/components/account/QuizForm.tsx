"use client";

import { useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";
import { submitQuiz } from "@/app/actions/member";
import { ActionForm, SubmitButton } from "@/components/forms/FormKit";
import { cn } from "@/lib/utils";

type Question = { id: string; question: string; options: string[] };

/** Time is measured on the server; this countdown is only a guide and submits when it reaches zero. */
export function QuizForm({ quizId, questions, secondsLeft }: { quizId: string; questions: Question[]; secondsLeft: number | null }) {
  const [left, setLeft] = useState(secondsLeft);
  const submitRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (secondsLeft === null) return;
    const end = Date.now() + secondsLeft * 1000;
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(id);
        submitRef.current?.querySelector("button")?.click();
      }
    }, 500);
    return () => clearInterval(id);
  }, [secondsLeft]);

  return (
    <ActionForm action={submitQuiz.bind(null, quizId)} spamProtection={false} resetOnSuccess={false} className="space-y-6">
      {left !== null && (
        <p role="timer" className={cn("sticky top-[84px] z-10 inline-flex items-center gap-2 rounded-full border bg-white px-4 py-2 text-sm font-semibold tabular-nums shadow-card", left <= 15 ? "border-brand text-brand" : "border-line")}>
          <Timer className="h-4 w-4" aria-hidden /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </p>
      )}
      {questions.map((q, i) => (
        <fieldset key={q.id} className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <legend className="sr-only">Question {i + 1}</legend>
          <p className="font-semibold leading-7"><span className="mr-1 text-brand">{i + 1}.</span> {q.question}</p>
          <div className="mt-4 space-y-2">
            {q.options.map((o, n) => (
              <label key={n} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line px-4 py-2.5 text-sm transition hover:border-ink/40 has-[:checked]:border-ink has-[:checked]:bg-paper">
                <input type="radio" name={`q:${q.id}`} value={n} className="h-4 w-4 shrink-0 accent-[#C61000]" /> {o}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div ref={submitRef}><SubmitButton pendingLabel="Submitting…">Submit answers</SubmitButton></div>
    </ActionForm>
  );
}
