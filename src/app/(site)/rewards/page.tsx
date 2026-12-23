import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, Gift, Landmark, ShieldCheck, TicketCheck } from "lucide-react";
import { EarnCards } from "@/components/account/EarnCards";
import { buttonClasses, ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/EmptyState";
import { PageHero, Section, SectionHeading } from "@/components/ui/Layout";
import { AUDIENCE_LEVELS, CAMPAIGN_CATEGORIES, points, REWARDS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const on = (await getRewardsConfig())?.settings.programme_enabled;
  return {
    title: REWARDS.programme,
    description: "Recognition for IT and cybersecurity professionals who take part: events, technology discovery, vendor conversations and learning.",
    alternates: { canonical: "/rewards" },
    robots: on ? undefined : { index: false },
  };
}

const OPTION_ICONS: Record<string, typeof Gift> = { bank_transfer: Landmark, gift_card: TicketCheck, physical_gift: Gift };

async function activeSponsors() {
  if (!isServiceRoleConfigured()) return [];
  const now = new Date().toISOString();
  const { data } = await createServiceClient().from("reward_campaigns")
    .select("id, name, category, sponsor:sponsors(name, logo_url, website, is_active)").eq("status", "active").lte("starts_at", now).gte("ends_at", now).order("starts_at");
  return (data ?? []).filter((c) => c.sponsor?.is_active);
}

export default async function RewardsPage() {
  const [config, campaigns] = await Promise.all([getRewardsConfig(), activeSponsors()]);
  if (!config) notFound();
  const { settings: s, activities, options } = config;
  const value = (key: string) => {
    const a = activities.find((x) => x.key === key && x.enabled);
    return a ? points(a.points) : "–";
  };
  return (
    <>
      <PageHero eyebrow={REWARDS.programme} title="Your time in the community counts" description={`Earn ${REWARDS.currency} for verified participation: attending events, exploring technology, meeting providers and sharing what you know.`}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/account/register" size="lg">Create your account</ButtonLink>
          <ButtonLink href="/account/login" variant="outline-light" size="lg">Sign in</ButtonLink>
        </div>
      </PageHero>
      {!s.programme_enabled && <div className="mx-auto max-w-7xl px-5 pt-8 sm:px-8"><Notice>{REWARDS.programme} hasn&apos;t launched yet. You can create an account now; earning starts at launch.</Notice></div>}

      <Section tone="paper">
        <SectionHeading title="How you earn" description="Points are added once an activity has been verified. Buying something or closing a deal never earns points." />
        <EarnCards activities={activities} links={false} />
        <div className="mt-10 overflow-hidden rounded-2xl border border-line bg-white">
          <table className="w-full text-left text-sm">
            <caption className="px-5 pt-5 text-left font-display text-lg font-bold sm:px-6">Event points</caption>
            <thead><tr className="border-b border-line text-xs text-muted"><th scope="col" className="px-5 py-3 font-semibold sm:px-6">Event for</th><th scope="col" className="px-3 py-3 text-right font-semibold">In person</th><th scope="col" className="px-5 py-3 text-right font-semibold sm:px-6">Virtual</th></tr></thead>
            <tbody className="divide-y divide-line">
              {AUDIENCE_LEVELS.map((l) => (
                <tr key={l.value}><th scope="row" className="px-5 py-3.5 font-medium sm:px-6">{l.label}</th><td className="px-3 py-3.5 text-right font-display font-bold tabular-nums">{value(`event_physical_${l.value}`)}</td><td className="px-5 py-3.5 text-right font-display font-bold tabular-nums sm:px-6">{value(`event_virtual_${l.value}`)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section>
        <SectionHeading title="How you redeem" description={`Once you have ${points(s.redemption_threshold)} points you can ask to redeem them. Our team reviews every request.`} />
        <ul className="grid gap-4 md:grid-cols-3">
          {options.filter((o) => o.enabled).map((o) => {
            const Icon = OPTION_ICONS[o.key] ?? Gift;
            return <li key={o.key} className="rounded-2xl border border-line p-6"><Icon className="h-6 w-6 text-brand" aria-hidden /><h3 className="mt-4 font-bold">{o.label}</h3><p className="mt-2 text-sm leading-6 text-muted">{o.description}</p></li>;
          })}
        </ul>
        <p className="mt-6 max-w-3xl text-sm leading-6 text-muted">{s.conversion_note}{!s.redemptions_open && " Redemptions aren't open yet."}</p>
      </Section>

      {campaigns.length > 0 && (
        <Section tone="paper">
          <SectionHeading title="Programme sponsors" description="Sponsors help fund rewards and gifts. They don't influence marketplace results, rankings or our recommendations." />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((c) => (
              <li key={c.id} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5">
                {c.sponsor!.logo_url && <div className="relative h-12 w-24 shrink-0"><Image src={c.sponsor!.logo_url} alt="" fill sizes="96px" className="object-contain" /></div>}
                <div><p className="font-bold">{c.sponsor!.website ? <a href={c.sponsor!.website} target="_blank" rel="noopener noreferrer sponsored" className="hover:text-brand">{c.sponsor!.name}</a> : c.sponsor!.name}</p><p className="text-xs text-muted">Sponsored · {CAMPAIGN_CATEGORIES.find((x) => x.value === c.category)?.label}</p></div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section tone="ink">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">Fair by design</h2>
            <p className="mt-4 max-w-xl leading-7 text-white/70">Please check that your employer&apos;s gift and ethics policies allow you to accept a reward before you redeem.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/account/register" size="lg">Create your account</ButtonLink>
              <Link href="/rewards/terms" className={buttonClasses("outline-light", "lg")}>Read the terms <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          </div>
          <ul className="space-y-5">
            {[
              [BadgeCheck, "Verified, not claimed", "Attendance is checked at the event, and both sides confirm a meeting before points are added."],
              [ShieldCheck, "Your details stay yours", "You choose whether your name appears on the leaderboard, and vendors only see what they need to respond."],
              [Gift, "Clearly labelled sponsorship", "Sponsored quizzes always say so and award gifts from the sponsor, never points."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Gift;
              return <li key={t as string} className="flex gap-4"><I className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden /><div><h3 className="font-bold text-white">{t as string}</h3><p className="mt-1 text-sm leading-6 text-white/70">{d as string}</p></div></li>;
            })}
          </ul>
        </div>
      </Section>
    </>
  );
}
