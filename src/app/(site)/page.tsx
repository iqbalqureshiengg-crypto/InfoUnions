import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, Award, Briefcase, Building2, Handshake, Lightbulb, Network, Newspaper, Search, Store, Users, Compass, BookOpen,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Eyebrow, Section, SectionHeading } from "@/components/ui/Layout";
import { MemberCardVisual, PointsWordmark } from "@/components/rewards/InfoPoints";
import { JoinTeamSection } from "@/components/careers/JoinTeamSection";
import { NetworkVisual } from "@/components/home/NetworkVisual";
import { ArticleCard } from "@/components/news/ArticleCard";
import { EventCard } from "@/components/events/EventCard";
import { MarketplaceSearchBar } from "@/components/marketplace/SearchBar";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { getSiteSettings } from "@/lib/data/settings";
import { getLatestArticles } from "@/lib/data/articles";
import { getUpcomingEvents } from "@/lib/data/events";
import { getVendorCategories } from "@/lib/data/marketplace";
import { FEATURED_MARKETPLACE_CATEGORIES } from "@/lib/reference-data";
import { BRAND } from "@/lib/constants";
import { REWARDS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";

export const revalidate = 300;

export const metadata: Metadata = { alternates: { canonical: "/" } };

const pillars = [
  {
    icon: Newspaper,
    title: "Media & Insights",
    body: "Technology and cybersecurity news, expert perspectives, leadership interviews and industry reports for decision-makers.",
    cta: "Read Insights",
    href: "/news",
  },
  {
    icon: Users,
    title: "Leadership & Community",
    body: "Roundtables, summits, roadshows, executive meetups and awards that bring technology leaders together.",
    cta: "Join the Community",
    href: "/community",
  },
  {
    icon: Store,
    title: "Technology Marketplace",
    body: "Discover technology providers, products and solutions, and connect directly with the right companies.",
    cta: "Explore Marketplace",
    href: "/marketplace",
  },
];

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
    cta: "Apply to Join",
    href: "/community#apply",
  },
  {
    icon: Building2,
    title: "Solution Providers",
    body: "Get your technology solutions discovered by enterprise decision-makers.",
    cta: "List Your Company",
    href: "/marketplace/list-your-company",
  },
  {
    icon: Handshake,
    title: "Industry Partners",
    body: "Partner with InfoUnions on events, content, research and community programmes.",
    cta: "Partner With Us",
    href: "/partner",
  },
];

export default async function HomePage() {
  const [settings, articles, events, categories, rewards] = await Promise.all([
    getSiteSettings(),
    getLatestArticles(3),
    getUpcomingEvents(3),
    getVendorCategories(),
    getRewardsConfig(),
  ]);
  const home = settings.homepage;
  const featuredCategories = FEATURED_MARKETPLACE_CATEGORIES.map((slug) => categories.find((c) => c.slug === slug)).filter(
    (c): c is NonNullable<typeof c> => Boolean(c),
  );

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="bg-grid-dark absolute inset-0" aria-hidden />
        <div className="absolute -left-40 top-1/3 h-[28rem] w-[28rem] rounded-full bg-brand/20 blur-3xl" aria-hidden />
        <Container className="relative grid items-center gap-12 py-20 sm:py-24 lg:grid-cols-12 lg:py-28">
          <div className="animate-fade-up lg:col-span-7">
            <Eyebrow light>{home.hero_eyebrow}</Eyebrow>
            <h1 className="mt-5 text-4xl font-bold leading-[1.08] text-white sm:text-5xl lg:text-[3.6rem]">{home.hero_title}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/75">{home.hero_description}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/marketplace" size="lg">
                Explore Technology Solutions <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/events" variant="outline-light" size="lg">
                Explore Upcoming Events
              </ButtonLink>
            </div>
            <p className="mt-12 text-xs font-bold tracking-[0.24em] text-white/45">{BRAND.secondary}</p>
          </div>
          <div className="lg:col-span-5">
            <NetworkVisual />
          </div>
        </Container>
      </section>

      {/* Three pillars */}
      <Section tone="paper">
        <SectionHeading
          eyebrow="What we do"
          title="One ecosystem. Three ways to grow."
          description="InfoUnions brings together media, community and marketplace so technology leaders and solution providers can learn, connect and do business."
          align="center"
        />
        <div className="grid gap-6 md:grid-cols-3">
          {pillars.map((p, i) => (
            <Link
              key={p.title}
              href={p.href}
              className={`group relative flex flex-col overflow-hidden rounded-2xl p-8 transition duration-300 hover:-translate-y-1 ${
                i === 1 ? "bg-ink text-white" : "border border-line bg-white shadow-card hover:shadow-card-hover"
              }`}
            >
              <span className={`absolute right-6 top-6 font-display text-5xl font-bold ${i === 1 ? "text-white/10" : "text-ink/5"}`}>0{i + 1}</span>
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${i === 1 ? "bg-brand text-white" : "bg-brand-tint text-brand"}`}>
                <p.icon className="h-6 w-6" />
              </span>
              <h3 className={`mt-6 text-xl font-bold ${i === 1 ? "text-white" : ""}`}>{p.title}</h3>
              <p className={`mt-3 flex-1 text-sm leading-6 ${i === 1 ? "text-white/70" : "text-muted"}`}>{p.body}</p>
              <span className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold ${i === 1 ? "text-white" : "text-brand"}`}>
                {p.cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </Section>

      {/* Featured news */}
      <Section>
        <SectionHeading
          eyebrow="News & Insights"
          title="Latest from the technology world"
          action={<ButtonLink href="/news" variant="outline">View all insights</ButtonLink>}
        />
        {articles.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        ) : (
          <EmptyState title="Insights are coming soon" description="Our editorial team is preparing the first articles." />
        )}
      </Section>

      {/* Upcoming events */}
      <Section tone="paper">
        <SectionHeading
          eyebrow="Events"
          title="Upcoming events"
          description="Roundtables, summits and meetups where technology leaders connect."
          action={<ButtonLink href="/events" variant="outline">All events</ButtonLink>}
        />
        {events.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <EmptyState title="New events will be announced soon" description="Subscribe to our newsletter to hear first." />
        )}
      </Section>

      {/* Marketplace preview */}
      <section className="relative overflow-hidden bg-ink py-20 text-white sm:py-24">
        <div className="bg-grid-dark absolute inset-0" aria-hidden />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <Container className="relative">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow light>Technology Marketplace</Eyebrow>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-4xl">{home.marketplace_title}</h2>
            <p className="mt-4 text-lg text-white/70">{home.marketplace_description}</p>
          </div>
          <div className="mx-auto mt-10 max-w-3xl">
            <MarketplaceSearchBar placeholder="Search technologies, solutions or companies..." dark />
          </div>
          <div className="mx-auto mt-8 max-w-4xl">
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Popular categories</p>
            <ul className="flex flex-wrap justify-center gap-2.5">
              {featuredCategories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/marketplace/search?category=${c.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white/90 transition hover:border-brand hover:bg-brand"
                  >
                    <Search className="h-3.5 w-3.5 opacity-60" /> {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* InfoPoints: only once the rewards programme is switched on */}
      {rewards?.settings.programme_enabled && (
        <Section tone="paper">
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <PointsWordmark className="text-2xl sm:text-3xl" />
              <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">Get recognised for taking part</h2>
              <p className="mt-4 max-w-xl text-lg leading-8 text-muted">{`Earn ${REWARDS.currency} when you attend events, explore technology companies and meet solution providers, then ask to redeem them.`}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/account/register" size="lg">Start earning <ArrowRight className="h-4 w-4" /></ButtonLink>
                <ButtonLink href="/rewards" variant="outline" size="lg">See how it works</ButtonLink>
              </div>
            </div>
            <MemberCardVisual activities={rewards.activities} />
          </div>
        </Section>
      )}

      {/* Why InfoUnions */}
      <Section>
        <SectionHeading eyebrow="Why InfoUnions" title="Built for the people who shape enterprise technology" align="center" />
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

      {/* Join the ecosystem */}
      <Section tone="paper">
        <SectionHeading eyebrow="Join the ecosystem" title="Where do you fit in?" align="center" />
        <div className="grid gap-6 md:grid-cols-3">
          {audiences.map((a) => (
            <div key={a.title} className="flex flex-col rounded-2xl border border-line bg-white p-8 shadow-card">
              <a.icon className="h-8 w-8 text-brand" />
              <h3 className="mt-5 text-xl font-bold">{a.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">{a.body}</p>
              <ButtonLink href={a.href} variant="dark" className="mt-6 self-start">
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
