import { NextResponse } from "next/server";
import { getCurrentMember } from "@/lib/member-auth";
import type { LiveQuiz } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

/** The quiz to announce on the website right now, or null. A member isn't told about a quiz they've already taken. */
async function liveQuiz(): Promise<LiveQuiz | null> {
  if (!isServiceRoleConfigured()) return null;
  const config = await getRewardsConfig();
  if (!config?.settings.programme_enabled) return null;
  const db = createServiceClient();
  const now = new Date().toISOString();
  const { data } = await db.from("quizzes")
    .select("id, kind, title, closes_at, time_limit_seconds, prize_details, questions:quiz_questions(count), campaign:reward_campaigns(sponsor:sponsors(name))")
    .eq("status", "published").lte("opens_at", now).gt("closes_at", now).order("kind").order("closes_at").limit(10);
  if (!data?.length) return null;

  const member = await getCurrentMember();
  if (member && member.status !== "active") return null;
  const { data: attempts } = member
    ? await db.from("quiz_attempts").select("quiz_id, submitted_at").eq("member_id", member.id).in("quiz_id", data.map((q) => q.id))
    : { data: null };
  const quiz = data.find((q) => !attempts?.some((a) => a.quiz_id === q.id && a.submitted_at));
  if (!quiz) return null;

  const win = config.activities.find((a) => a.key === "daily_quiz_win" && a.enabled);
  return {
    id: quiz.id,
    title: quiz.title,
    daily: quiz.kind === "daily",
    closesIn: new Date(quiz.closes_at).getTime() - Date.now(),
    questions: quiz.questions[0]?.count ?? 0,
    minutes: quiz.time_limit_seconds ? Math.ceil(quiz.time_limit_seconds / 60) : null,
    points: quiz.kind === "daily" ? (win?.points ?? null) : null,
    prize: quiz.kind === "sponsored" ? quiz.prize_details : null,
    sponsor: quiz.campaign?.sponsor?.name ?? null,
    signedIn: Boolean(member),
    started: Boolean(attempts?.some((a) => a.quiz_id === quiz.id)),
  };
}

export async function GET() {
  return NextResponse.json(await liveQuiz(), { headers: { "Cache-Control": "private, no-store" } });
}
