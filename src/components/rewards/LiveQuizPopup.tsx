"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { PointsCoin } from "@/components/rewards/InfoPoints";
import { buttonClasses } from "@/components/ui/Button";
import { points, REWARDS, type LiveQuiz } from "@/lib/rewards/config";

const SHOW_AFTER = 2500;
const CLOSED_KEY = "iu-quiz-closed";

function wasClosed(id: string) {
  try {
    return localStorage.getItem(CLOSED_KEY) === id;
  } catch {
    return false;
  }
}
function rememberClosed(id: string) {
  try {
    localStorage.setItem(CLOSED_KEY, id);
  } catch {
    // Private browsing can block storage: the card then opens again on the next visit.
  }
}

const two = (n: number) => String(n).padStart(2, "0");

/**
 * Announces an open quiz in the corner of the website. It never covers the page
 * or takes the keyboard focus. Closing it leaves a small coin that opens it
 * again, and it stays closed for that quiz on later visits. The homepage starts
 * with a small button instead, so the moving picture stays in view.
 */
export function LiveQuizPopup() {
  const [quiz, setQuiz] = useState<(LiveQuiz & { endsAt: number }) | null>(null);
  const home = usePathname() === "/";
  /** What the visitor chose; null until they open or close it. */
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [closedBefore, setClosedBefore] = useState(false);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch("/api/quiz/live", { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((q: LiveQuiz | null) => {
          if (!q) return;
          setLeft(q.closesIn);
          setQuiz({ ...q, endsAt: Date.now() + q.closesIn });
          setClosedBefore(wasClosed(q.id));
        })
        .catch(() => {
          // The website works the same without it.
        });
    }, SHOW_AFTER);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!quiz) return;
    const id = setInterval(() => setLeft(quiz.endsAt - Date.now()), 1000);
    return () => clearInterval(id);
  }, [quiz]);

  if (!quiz || left <= 0) return null;

  const name = quiz.daily ? "Daily quiz" : "Sponsored quiz";
  const href = `/account/quizzes/${quiz.id}`;
  const seconds = Math.floor(left / 1000);
  const hours = Math.floor(seconds / 3600);
  const clock = hours >= 48 ? `${Math.floor(hours / 24)} days` : `${two(hours)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
  const facts = [`${quiz.questions} question${quiz.questions === 1 ? "" : "s"}`, quiz.minutes && `${quiz.minutes} minute${quiz.minutes === 1 ? "" : "s"}`].filter(Boolean).join(", ");

  const open = chosen ?? (!home && !closedBefore);
  if (!open && home) {
    return (
      <button type="button" onClick={() => setChosen(true)} aria-label={`${name} is live. Show details`}
        className="quiz-pop fixed bottom-3 right-3 z-30 flex min-h-12 items-center gap-2.5 rounded-full bg-white py-1 pl-1.5 pr-4 text-sm font-semibold text-ink shadow-card-hover transition hover:scale-105 sm:bottom-5 sm:right-6">
        <PointsCoin className="h-9 w-9" />
        <span>{name}<span className="hidden sm:inline"> is live</span></span>
        <LiveDot className="h-2.5 w-2.5" />
      </button>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setChosen(true)} aria-label={`${name} is live. Show details`} title={`${name} is live`}
        className="quiz-pop fixed bottom-4 right-4 z-30 rounded-full shadow-card-hover transition hover:scale-105 sm:bottom-6 sm:right-6">
        <PointsCoin className="h-14 w-14" />
        <LiveDot className="absolute right-0 top-0 h-4 w-4 ring-2 ring-white" />
      </button>
    );
  }
  return (
    <section aria-label={`${name} is live`} className="quiz-pop fixed inset-x-4 bottom-4 z-30 overflow-hidden rounded-2xl bg-ink text-white shadow-2xl ring-1 ring-white/15 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[23rem]">
      <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/45 blur-3xl" aria-hidden />
      <div className="points-rings absolute inset-0" aria-hidden />
      <button type="button" aria-label="Close" onClick={() => { rememberClosed(quiz.id); setChosen(false); }}
        className="absolute right-1.5 top-1.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white">
        <X className="h-5 w-5" aria-hidden />
      </button>
      <div className="relative p-5">
        <div className="flex items-center gap-4 pr-9">
          <PointsCoin className="quiz-coin h-16 w-16" />
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold"><LiveDot className="h-2.5 w-2.5" /> {name} is live</p>
            <h2 className="mt-1 line-clamp-2 text-lg font-bold leading-snug text-white">{quiz.title}</h2>
          </div>
        </div>
        <p className="mt-4 text-sm leading-6 text-white/75">
          {facts}. {quiz.points ? <>The winner earns <strong className="text-white">{points(quiz.points)} {REWARDS.currency}</strong>.</> : quiz.prize ? <>Prize: <strong className="text-white">{quiz.prize}</strong>.</> : null}
          {quiz.sponsor && <> Sponsored by {quiz.sponsor}.</>}
        </p>
        <p className="mt-3 text-sm text-white/75">Closes in <span className="font-display font-bold tabular-nums text-white">{clock}</span></p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={quiz.signedIn ? href : `/account/register?next=${encodeURIComponent(href)}`} className={buttonClasses("primary", "md")}>
            {quiz.signedIn ? (quiz.started ? "Finish the quiz" : "Take the quiz") : "Join free and play"} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          {!quiz.signedIn && <Link href={`/account/login?next=${encodeURIComponent(href)}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-white underline-offset-4 hover:underline">Sign in</Link>}
        </div>
      </div>
    </section>
  );
}

function LiveDot({ className }: { className: string }) {
  return <span className={`inline-block shrink-0 rounded-full bg-brand quiz-live ${className}`} aria-hidden />;
}
