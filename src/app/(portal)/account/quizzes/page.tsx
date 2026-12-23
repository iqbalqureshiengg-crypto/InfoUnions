import Link from "next/link";
import { Card, Empty, PageTitle, Status } from "@/components/account/AccountUI";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { buttonClasses } from "@/components/ui/Button";
import { savePrizeAddress } from "@/app/actions/member";
import { requireMember } from "@/lib/member-auth";
import { FULFILMENT_STATUS, points } from "@/lib/rewards/config";
import { getOpenQuizzes } from "@/lib/rewards/member-data";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Quizzes" };

export default async function Quizzes() {
  const member = await requireMember();
  const db = createServiceClient();
  const [config, open, { data: past }, { data: prizes }] = await Promise.all([
    getRewardsConfig(),
    getOpenQuizzes(member.id),
    db.from("quiz_attempts").select("id, score, total, timed_out, submitted_at, quiz:quizzes(id, title, kind, status, closes_at, winners:quiz_winners(member_id, transaction:reward_transactions(points)))")
      .eq("member_id", member.id).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(30),
    db.from("gift_fulfilments").select("id, status, recipient_name, phone, address, courier, tracking_number, gift:gift_items(name), winner:quiz_winners(quiz:quizzes(title))")
      .eq("member_id", member.id).not("quiz_winner_id", "is", null).order("created_at", { ascending: false }),
  ]);
  const activity = config?.activities.find((a) => a.key === "daily_quiz_win");
  return (
    <div className="space-y-6">
      <PageTitle title="Quizzes" description={`${activity?.enabled ? `The daily quiz winner earns ${points(activity.points)} points. ` : ""}Sponsored quizzes are separate: winners receive a gift from the sponsor, not points.`} />

      {prizes?.map((p) => (
        <Card key={p.id} title="You won a prize" action={<Status value={p.status} label={FULFILMENT_STATUS[p.status]} />}>
          <p className="text-sm"><strong>{p.gift?.name}</strong> from “{p.winner?.quiz?.title}”.{p.tracking_number && ` Sent with ${p.courier ?? "courier"}, tracking number ${p.tracking_number}.`}</p>
          {(p.status === "awaiting_details" || p.status === "ready") && (
            <details className="mt-4" open={p.status === "awaiting_details"}>
              <summary className="cursor-pointer text-sm font-semibold text-brand">Delivery details</summary>
              <ActionForm action={savePrizeAddress.bind(null, p.id)} spamProtection={false} resetOnSuccess={false} className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField name="recipientName" label="Recipient name" required defaultValue={p.recipient_name ?? member.full_name} />
                  <TextField name="phone" type="tel" label="Phone for delivery" required defaultValue={p.phone ?? member.phone ?? ""} />
                </div>
                <TextAreaField name="address" label="Delivery address with PIN code" required rows={3} defaultValue={p.address ?? ""} />
                <SubmitButton variant="dark" pendingLabel="Saving…">Save</SubmitButton>
              </ActionForm>
            </details>
          )}
        </Card>
      ))}

      {open.length ? open.map((q) => {
        const attempt = q.attempts[0];
        return (
          <Card key={q.id}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-brand">{q.kind === "sponsored" ? `Sponsored by ${q.campaign?.sponsor?.name}` : "Daily quiz"}</p>
                <h2 className="mt-1 text-lg font-bold">{q.title}</h2>
                {q.description && <p className="mt-1 text-sm text-muted">{q.description}</p>}
                {q.prize_details && <p className="mt-2 text-sm"><strong>Prize:</strong> {q.prize_details}</p>}
                <p className="mt-2 text-xs text-muted">Closes {formatDateTime(q.closes_at)}</p>
              </div>
              <Link href={`/account/quizzes/${q.id}`} className={buttonClasses(attempt?.submitted_at ? "outline" : "primary", "md", "shrink-0")}>
                {attempt?.submitted_at ? `Your score: ${attempt.score}/${attempt.total}` : attempt ? "Continue" : "Take the quiz"}
              </Link>
            </div>
          </Card>
        );
      }) : <Empty>There&apos;s no open quiz right now. Please check back soon.</Empty>}

      {past && past.length > 0 && (
        <Card title="Your results">
          <ul className="divide-y divide-line">
            {past.map((a) => {
              const mine = a.quiz?.winners.find((w) => w.member_id === member.id);
              return (
                <li key={a.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                  <div><Link href={`/account/quizzes/${a.quiz?.id}`} className="text-sm font-semibold hover:text-brand">{a.quiz?.title}</Link><p className="text-xs text-muted">{formatDate(a.submitted_at)} · score {a.score}/{a.total}{a.timed_out ? " · out of time" : ""}</p></div>
                  <div className="shrink-0 text-right">
                    {mine ? <Status value="verified" label="Winner" /> : <Status value="under_review" label={a.quiz?.status === "announced" ? "Taken" : "Awaiting result"} />}
                    {mine?.transaction && <p className="mt-1 font-display text-sm font-bold">+{points(mine.transaction.points)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
