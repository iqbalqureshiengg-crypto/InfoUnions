import type { Metadata } from "next";
import Link from "next/link";
import { Award, Lightbulb, MessagesSquare, Mic, Network, Trophy, Users } from "lucide-react";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/Layout";
import { EventCard } from "@/components/events/EventCard";
import { ButtonLink } from "@/components/ui/Button";
import { getUpcomingEvents } from "@/lib/data/events";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Technology Leadership Community",
  description: "An exclusive community for CIOs, CISOs, CTOs, IT Directors, cybersecurity and digital transformation leaders.",
  alternates: { canonical: "/community" },
};

const audience = ["CIOs", "CISOs", "CTOs", "IT Directors", "Cybersecurity Leaders", "Digital Transformation Leaders"];
const highlights = [
  { icon: Users, title: "Executive Roundtables", body: "Closed-door, peer-only discussions on the challenges that matter most." },
  { icon: Network, title: "Leadership Networking", body: "Build trusted relationships with peers across industries and cities." },
  { icon: MessagesSquare, title: "Industry Discussions", body: "Candid conversations on security, AI, cloud and transformation." },
  { icon: Mic, title: "Technology Summits", body: "Flagship gatherings with keynotes, panels and solution showcases." },
  { icon: Lightbulb, title: "Knowledge Sharing", body: "Share lessons learned and learn from leaders who have done it." },
  { icon: Award, title: "Leadership Recognition", body: "Opportunities to speak, contribute and be recognised by peers." },
  { icon: Trophy, title: "Industry Awards", body: "Celebrating leaders and teams delivering real technology outcomes." },
];

const steps = [
  { title: "Fill in one short form", body: "Your name, official email, phone, company, designation and city." },
  { title: "Confirm your email", body: "Open the link we send you and choose a password. If it isn't in your inbox, please check spam." },
  { title: "You're a member", body: "Sign in to complete your profile, register for events and connect with solution providers." },
];

export default async function CommunityPage() {
  const events = await getUpcomingEvents(3);
  return (
    <>
      <PageHero
        eyebrow="Leadership & Community"
        title="An exclusive community for technology leaders"
        description="InfoUnize brings senior technology and security leaders together to exchange ideas, solve shared challenges and shape what comes next."
      >
        <div className="flex flex-wrap gap-2">
          {audience.map((a) => (
            <span key={a} className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-medium text-white/90">{a}</span>
          ))}
        </div>
      </PageHero>

      <Section>
        <SectionHeading eyebrow="What members can expect" title="Built around peer-to-peer value" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((h, i) => (
            <div key={h.title} className={`rounded-2xl p-6 ${i === 0 ? "bg-ink text-white sm:col-span-2" : "border border-line"}`}>
              <h.icon className="h-7 w-7 text-brand" />
              <h3 className={`mt-4 text-lg font-bold ${i === 0 ? "text-white" : ""}`}>{h.title}</h3>
              <p className={`mt-2 text-sm leading-6 ${i === 0 ? "text-white/70" : "text-muted"}`}>{h.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {events.length > 0 && (
        <Section tone="paper">
          <SectionHeading eyebrow="Upcoming" title="Community events" action={<ButtonLink href="/events" variant="outline">All events</ButtonLink>} />
          <div className="grid gap-6 md:grid-cols-3">
            {events.map((e) => <EventCard key={e.id} event={e} />)}
          </div>
        </Section>
      )}

      <section id="apply" className="scroll-mt-24 py-16 sm:py-24">
        <Container className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeading
              eyebrow="Membership"
              title="Join the community"
              description="One member account is all you need. Create it with your official email and you're in."
            />
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <ButtonLink href="/account/register">Create your account</ButtonLink>
              <p className="text-sm text-muted">Already a member? <Link href="/account/login" className="font-semibold text-brand hover:underline">Sign in</Link></p>
            </div>
          </div>
          <ol className="space-y-6 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10 lg:col-span-6">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
                <div><h3 className="font-bold">{s.title}</h3><p className="mt-1 text-sm leading-6 text-muted">{s.body}</p></div>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
