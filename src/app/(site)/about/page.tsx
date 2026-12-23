import type { Metadata } from "next";
import { Building2, Newspaper, Store, Target, Telescope, Users } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/ui/Layout";
import { ButtonLink } from "@/components/ui/Button";
import { JoinTeamSection } from "@/components/careers/JoinTeamSection";
import { LogoSymbol } from "@/components/brand/Logo";
import { getSiteSettings } from "@/lib/data/settings";
import { BRAND } from "@/lib/constants";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About Us",
  description: "InfoUnions is a technology leadership ecosystem connecting decision-makers, innovators and solution providers.",
  alternates: { canonical: "/about" },
};

const pillars = [
  { icon: Newspaper, title: "Media", body: "Technology and cybersecurity news, insights, interviews, expert opinions and reports." },
  { icon: Users, title: "Community", body: "Leadership roundtables, networking, roadshows, executive meetups, summits and awards." },
  { icon: Store, title: "Marketplace", body: "A platform where businesses discover technology products, solutions and the companies offering them." },
];

const ecosystem = [
  "CIOs", "CISOs", "CTOs", "Chief Digital Officers", "IT Directors", "Heads of Information Security",
  "Cybersecurity Leaders", "Technology Professionals", "Enterprise Technology Buyers", "Technology Vendors & Solution Providers",
];

export default async function AboutPage() {
  const { about } = await getSiteSettings();
  return (
    <>
      <PageHero eyebrow="About InfoUnions" title="Uniting the people who shape enterprise technology" description={about.who_we_are} />

      <Section>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Who we are" title="A technology leadership ecosystem" />
            <p className="leading-8 text-ink-soft">{about.who_we_are}</p>
            <p className="mt-6 text-xs font-bold tracking-[0.22em] text-brand">{BRAND.tagline}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-2xl bg-ink p-8 text-white">
              <Target className="h-8 w-8 text-brand" />
              <h3 className="mt-5 text-xl font-bold text-white">Our Mission</h3>
              <p className="mt-3 leading-7 text-white/75">{about.mission}</p>
            </div>
            <div className="rounded-2xl border border-line bg-paper p-8">
              <Telescope className="h-8 w-8 text-brand" />
              <h3 className="mt-5 text-xl font-bold">Our Vision</h3>
              <p className="mt-3 leading-7 text-ink-soft">{about.vision}</p>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="paper">
        <SectionHeading eyebrow="What we do" title="Three core pillars" description={about.what_we_do} />
        <div className="grid gap-6 md:grid-cols-3">
          {pillars.map((p) => (
            <div key={p.title} className="rounded-2xl border border-line bg-white p-8 shadow-card">
              <p.icon className="h-8 w-8 text-brand" />
              <h3 className="mt-5 text-xl font-bold">{p.title}</h3>
              <p className="mt-3 text-sm leading-6 text-muted">{p.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Our industry ecosystem" title="One network. Infinite possibilities." description="InfoUnions brings together the full spectrum of the enterprise technology community." />
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/community#apply">Join the Community</ButtonLink>
              <ButtonLink href="/partner" variant="outline">Partner With Us</ButtonLink>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-2xl bg-ink p-8 sm:p-10">
            <div className="bg-grid-dark absolute inset-0" aria-hidden />
            <div className="relative">
              <LogoSymbol reversed className="h-10 w-auto" />
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {ecosystem.map((e) => (
                  <li key={e} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-white/90">
                    <Building2 className="h-4 w-4 shrink-0 text-brand" /> {e}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Section>

      <JoinTeamSection tone="paper" />
    </>
  );
}
