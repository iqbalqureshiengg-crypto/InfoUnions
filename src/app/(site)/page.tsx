import type { Metadata } from "next";
import { ArrowRight, Award, BookOpen, Briefcase, Building2, Compass, Handshake, Lightbulb, Network } from "lucide-react";
import { MemberCardVisual, PointsWordmark } from "@/components/rewards/InfoPoints";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Section, SectionHeading } from "@/components/ui/Layout";
import { HomeScene, type SceneEvent } from "@/components/home/scene/HomeScene";
import { JoinTeamSection } from "@/components/careers/JoinTeamSection";
import { CirclesTeaser } from "@/components/marketplace/CirclesTeaser";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { getSiteSettings } from "@/lib/data/settings";
import { getLatestArticles } from "@/lib/data/articles";
import { getUpcomingEvents } from "@/lib/data/events";
import { getVendorCategories } from "@/lib/data/marketplace";
import { FEATURED_MARKETPLACE_CATEGORIES } from "@/lib/reference-data";
import { BRAND, eventFormatLabel, eventTypeLabel } from "@/lib/constants";
import { REWARDS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import type { EventItem } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export const revalidate = 300;

export const metadata: Metadata = { alternates: { canonical: "/" } };

const reasons = [
  { icon: Network, title: "Industry Connections", body: "Meet peers, decision-makers and innovators across the technology ecosystem." },
  { icon: Compass, title: "Technology Discovery", body: "Find solution providers by technology, category or business need." },
  { icon: Handshake, title: "Leadership Collaboration", body: "Exchange ideas in closed-door roundtables and leadership forums." },
  { icon: BookOpen, title: "Knowledge Sharing", body: "Stay informed with insight on cybersecurity, AI, cloud and transformation." },
  { icon: Briefcase, title: "Business Opportunities", body: "Connect enterprise buyers with the providers that can solve their challenges." },
  { icon: Award, title: "Industry Recognition", body: "Celebrate leaders and teams who drive meaningful technology outcomes." },
];

const audiences = [
  {
    icon: Lightbulb,
    title: "Technology Leaders",
    body: "CIOs, CISOs, CTOs and IT leaders: join an exclusive community of peers.",
    cta: "Join as a Member",
    href: null, // Depends on whether member accounts are switched on.
  },
  {
    icon: Building2,
    title: "OEMs & Solution Providers",
    body: "Get your technology solutions discovered by enterprise decision-makers.",
    cta: "List Your Company",
    href: "/marketplace/list-your-company",
  },
  {
    icon: Handshake,
    title: "Industry Partners",
    body: `Partner with ${BRAND.name} on events, content, research and community programmes.`,
    cta: "Partner With Us",
    href: "/partner",
  },
];

function toSceneEvent(e: EventItem): SceneEvent {
  return {
    id: e.id,
    href: `/events/${e.slug}`,
    day: new Intl.DateTimeFormat("en-IN", { day: "numeric", timeZone: e.timezone }).format(new Date(e.startsAt)),
    date: formatDate(e.startsAt, { timeZone: e.timezone }),
    title: e.title,
    place: [eventTypeLabel(e.eventType), e.city ?? eventFormatLabel(e.format)].join(", "),
    summary: e.summary,
    isSample: e.isSample,
  };
}

export default async function HomePage() {
  const [settings, articles, events, categories, rewards] = await Promise.all([
    getSiteSettings(),
    getLatestArticles(3),
    getUpcomingEvents(4),
    getVendorCategories(),
    getRewardsConfig(),
  ]);
  const home = settings.homepage;
  const joinHref = rewards?.settings.programme_enabled ? "/account/register" : "/community#apply";
  const featuredCategories = FEATURED_MARKETPLACE_CATEGORIES.map((slug) => categories.find((c) => c.slug === slug)).filter(
    (c): c is NonNullable<typeof c> => Boolean(c),
  );

  return (
    <>
      <HomeScene
        hero={{ title: home.marketplace_title, text: home.marketplace_description }}
        categories={featuredCategories.map(({ slug, name }) => ({ slug, name }))}
        events={events.map(toSceneEvent)}
        points={
          rewards?.settings.programme_enabled
            ? {
                wordmark: <PointsWordmark dark className="text-2xl sm:text-3xl" />,
                text: `${REWARDS.currency} are our reward points for members. Earn them when you attend events, explore technology companies and meet solution providers, then ask to redeem them.`,
                card: <MemberCardVisual activities={rewards.activities} />,
              }
            : null
        }
        articles={articles.map((a) => ({
          id: a.id,
          href: `/news/${a.slug}`,
          title: a.title,
          meta: [a.category?.name, `${a.readingMinutes} min read`].filter(Boolean).join(", "),
          isSample: a.isSample,
        }))}
        join={{ eyebrow: home.hero_eyebrow, title: home.hero_title, text: home.hero_description, href: joinHref }}
      />

      {/* Why us */}
      <Section>
        <SectionHeading eyebrow={`Why ${BRAND.name}`} title="Built for the people who shape enterprise technology" align="center" />
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map((r) => (
            <div key={r.title} className="group bg-white p-8 transition hover:bg-paper">
              <r.icon className="h-7 w-7 text-brand" />
              <h3 className="mt-5 text-lg font-bold">{r.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{r.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <CirclesTeaser />

      {/* Join the ecosystem */}
      <Section tone="paper">
        <SectionHeading eyebrow="Join the ecosystem" title="Where do you fit in?" align="center" />
        <div className="grid gap-6 md:grid-cols-3">
          {audiences.map((a) => (
            <div key={a.title} className="flex flex-col rounded-2xl border border-line bg-white p-8 shadow-card">
              <a.icon className="h-8 w-8 text-brand" />
              <h3 className="mt-5 text-xl font-bold">{a.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">{a.body}</p>
              <ButtonLink href={a.href ?? joinHref} variant="dark" className="mt-6 self-start">
                {a.cta} <ArrowRight className="h-4 w-4" />
              </ButtonLink>
            </div>
          ))}
        </div>
      </Section>

      <JoinTeamSection />

      {/* Newsletter */}
      <section className="bg-brand py-16 text-white">
        <Container className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold text-white">{home.newsletter_title}</h2>
            <p className="mt-3 max-w-lg text-white/85">{home.newsletter_description}</p>
          </div>
          <NewsletterForm source="homepage" dark />
        </Container>
      </section>
    </>
  );
}
