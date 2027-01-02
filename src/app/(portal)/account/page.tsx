import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Clock, Coins, Gift, HelpCircle } from "lucide-react";
import { Card, Empty, Stat, Status } from "@/components/account/AccountUI";
import { BalanceCard } from "@/components/account/BalanceCard";
import { EarnCards } from "@/components/account/EarnCards";
import { MarketingForm } from "@/components/account/PrivacyForms";
import { ConfirmCompanyForm, PersonalEmailForm, ResendPersonalLink } from "@/components/account/CompanyForms";
import { TransactionList } from "@/components/account/TransactionList";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/EmptyState";
import { getUpcomingEvents } from "@/lib/data/events";
import { requireMember } from "@/lib/member-auth";
import { ENQUIRY_STATUS, MEETING_STATUS, meetingStatus, points, REWARDS } from "@/lib/rewards/config";
import { getOpenQuizzes, getProfilePercent, getTransactions, getWallet } from "@/lib/rewards/member-data";
import { companyCheckDue, personalEmailMissing } from "@/lib/membership";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate, formatDateTime } from "@/lib/utils";

export default async function Overview({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const member = await requireMember();
  const { welcome } = await searchParams;
  const db = createServiceClient();
  const [config, missing, wallet, tx, percent, quizzes, events, { data: enquiries }, { data: meetings }] = await Promise.all([
    getRewardsConfig(),
    personalEmailMissing(member),
    getWallet(member.id),
    getTransactions(member.id, 1, 5),
    getProfilePercent(member.id),
    getOpenQuizzes(member.id),
    getUpcomingEvents(3),
    db.from("enquiry_rewards").select("inquiry_id, status, inquiry:vendor_inquiries(vendor_name_snapshot, reference)").eq("member_id", member.id).order("created_at", { ascending: false }).limit(3),
    db.from("vendor_meetings").select("id, status, scheduled_at, topic, vendor:vendors(name)").eq("member_id", member.id).order("created_at", { ascending: false }).limit(3),
  ]);
  const goal = config?.settings.redemption_threshold ?? 0;

  return (
    <div className="space-y-8">
      {welcome && <Notice tone="success"><strong>Welcome to {REWARDS.programme}.</strong> Your account is ready.{percent < 100 && <> Next, <Link href="/account/profile" className="font-semibold text-brand">complete your profile</Link>.</>}</Notice>}

      {/* Members from before this question existed. undefined = the consent migration hasn't been run yet. */}
      {member.marketing_consent === null && <Card title="One question for you"><MarketingForm answer={null} /></Card>}

      {/* Stays until the address is confirmed: without one, a lost office inbox and a forgotten password lock the person out. */}
      {missing && (missing.waitingFor ? (
        <Card title="Confirm your personal email">
          <p className="mb-4 text-sm leading-6 text-ink-soft">Open the link we sent to <strong className="text-ink">{missing.waitingFor}</strong>. Until then, you could lose this account if you leave your company.</p>
          <div className="flex flex-wrap items-start gap-3"><ResendPersonalLink /><Link href="/account/company#personal" className={buttonClasses("outline")}>Use a different address</Link></div>
        </Card>
      ) : (
        <Card title="Add a personal email">
          <p className="mb-5 max-w-2xl text-sm leading-6 text-ink-soft">You sign in with <strong className="text-ink">{member.email}</strong>. If you leave your company, you won&apos;t be able to open links we send there. Add a personal email, such as your Gmail, and keep your account and points.</p>
          <PersonalEmailForm />
        </Card>
      ))}

      {companyCheckDue(member, config?.settings.company_check_months) && (
        <Card title={`Do you still work at ${member.company}?`}>
          <p className="mb-4 text-sm leading-6 text-ink-soft">If you&apos;ve moved, update your company. Your points, badges and history stay with you.</p>
          <div className="flex flex-wrap items-start gap-3"><ConfirmCompanyForm /><Link href="/account/company" className={buttonClasses("outline")}>I&apos;ve moved</Link></div>
        </Card>
      )}

      <BalanceCard as="h1" name={member.full_name} available={wallet.available} goal={goal} redemptionsOpen={Boolean(config?.settings.redemptions_open)} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat icon={Coins} label="Total earned" value={points(wallet.earned)} />
        <Stat icon={Clock} label="Pending" value={points(wallet.pending)} hint="Waiting for confirmation" />
        <Stat icon={Gift} label="Redeemed" value={points(wallet.redeemed)} hint={wallet.held ? `${points(wallet.held)} on hold` : undefined} />
        <Stat icon={Check} label="Profile" value={`${percent}%`} hint={percent < 100 ? <Link href="/account/profile" className="font-semibold text-brand">Complete it</Link> : "Complete"} />
      </div>

      {quizzes.filter((q) => !q.attempts[0]?.submitted_at).slice(0, 1).map((q) => (
        <Link key={q.id} href={`/account/quizzes/${q.id}`} className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 transition hover:border-ink sm:p-6">
          <span className="flex items-start gap-4">
            <HelpCircle className="mt-0.5 h-6 w-6 shrink-0 text-brand" aria-hidden />
            <span>
              <span className="block font-display font-bold">{q.title}</span>
              <span className="mt-1 block text-sm text-muted">{q.kind === "sponsored" ? `Sponsored by ${q.campaign?.sponsor?.name}` : "Daily quiz"} · closes {formatDateTime(q.closes_at)}</span>
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-brand" aria-hidden />
        </Link>
      ))}

      <section>
        <h2 className="mb-4 text-xl font-bold">Earn more {REWARDS.currency}</h2>
        <EarnCards activities={config?.activities ?? []} />
      </section>

      <Card title="Recent transactions" action={<Link href="/account/wallet" className="text-sm font-semibold text-brand">View all</Link>}>
        {tx.rows.length ? <TransactionList rows={tx.rows} /> : <Empty>Points you earn will be listed here.</Empty>}
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="My vendor enquiries" action={<Link href="/account/enquiries" className="text-sm font-semibold text-brand">View all</Link>}>
          {enquiries?.length ? (
            <ul className="divide-y divide-line">
              {enquiries.map((e) => <li key={e.inquiry_id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{e.inquiry?.vendor_name_snapshot}</span><span className="text-xs text-muted">{e.inquiry?.reference}</span></span><Status value={e.status} label={ENQUIRY_STATUS[e.status]} /></li>)}
            </ul>
          ) : <Empty>No enquiries yet.</Empty>}
        </Card>
        <Card title="My vendor meetings" action={<Link href="/account/meetings" className="text-sm font-semibold text-brand">View all</Link>}>
          {meetings?.length ? (
            <ul className="divide-y divide-line">
              {meetings.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{m.vendor?.name}</span><span className="text-xs text-muted">{m.scheduled_at ? formatDateTime(m.scheduled_at) : "Time to be set"}</span></span><Status value={meetingStatus(m)} label={MEETING_STATUS[meetingStatus(m)]} /></li>)}
            </ul>
          ) : <Empty>No meetings yet.</Empty>}
        </Card>
      </div>

      {events.length > 0 && (
        <Card title="Upcoming events" action={<Link href="/events" className="text-sm font-semibold text-brand">All events</Link>}>
          <ul className="divide-y divide-line">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.slug}`} className="flex items-start gap-3 py-3 hover:text-brand">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                  <span><span className="block text-sm font-semibold">{e.title}</span><span className="text-xs text-muted">{formatDate(e.startsAt)}{e.city ? ` · ${e.city}` : ""}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
