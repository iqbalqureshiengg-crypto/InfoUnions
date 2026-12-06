import type { Metadata } from "next";
import { Award, Lightbulb, MessagesSquare, Mic, Network, Trophy, Users } from "lucide-react";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/Layout";
import { CommunityApplicationForm } from "@/components/forms/CommunityApplicationForm";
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

export default async function CommunityPage() {
  const events = await getUpcomingEvents(3);
  return (
    <>
      <PageHero
        eyebrow="Leadership & Community"
        title="An exclusive community for technology leaders"
        description="InfoUnions brings senior technology and security leaders together to exchange ideas, solve shared challenges and shape what comes next."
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
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Membership"
              title="Apply to join the community"
              description="Membership is by application and reviewed by the InfoUnions team to keep the community focused on senior technology leaders."
            />
            <ul className="space-y-3 text-sm text-ink-soft">
              <li>• Applications are reviewed personally.</li>
              <li>• There is no fee to apply.</li>
              <li>• We&apos;ll contact you by email about next steps.</li>
            </ul>
          </div>
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10">
              <CommunityApplicationForm />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
