import type { Metadata } from "next";
import { Megaphone, Mic, Presentation, Store } from "lucide-react";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/Layout";
import { ContactForm } from "@/components/forms/ContactForm";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Partner With Us",
  description: "Partner with InfoUnions on events, content, marketplace visibility and community programmes for technology leaders.",
  alternates: { canonical: "/partner" },
};

const options = [
  { icon: Presentation, title: "Event partnerships", body: "Sponsor or co-host roundtables, summits, roadshows and awards." },
  { icon: Megaphone, title: "Media & content", body: "Thought leadership, interviews and editorial collaborations." },
  { icon: Store, title: "Marketplace visibility", body: "List your company and connect with enterprise technology buyers." },
  { icon: Mic, title: "Community programmes", body: "Support initiatives that bring technology leaders together." },
];

const kinds = [
  { value: "partnership", label: "Partnership" },
  { value: "sponsorship", label: "Event sponsorship" },
  { value: "advertising", label: "Advertising & media" },
  { value: "general", label: "Something else" },
];

export default function PartnerPage() {
  return (
    <>
      <PageHero eyebrow="Partner With Us" title="Grow with the InfoUnions ecosystem" description="Reach technology decision-makers through events, content, community and the InfoUnions Marketplace." />
      <Section>
        <SectionHeading eyebrow="Ways to partner" title="Partnership opportunities" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {options.map((o) => (
            <div key={o.title} className="rounded-2xl border border-line p-6">
              <o.icon className="h-7 w-7 text-brand" />
              <h3 className="mt-4 font-bold">{o.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{o.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm text-muted">
          Want to be listed in the marketplace? <ButtonLink href="/marketplace/list-your-company" variant="link">List your company</ButtonLink>
        </p>
      </Section>
      <section className="bg-paper py-16">
        <Container className="max-w-3xl">
          <h2 className="text-2xl font-bold">Start a conversation</h2>
          <p className="mb-8 mt-2 text-muted">Tell us about your goals and our partnerships team will get in touch.</p>
          <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10">
            <ContactForm defaultKind="partnership" kinds={kinds} />
          </div>
        </Container>
      </section>
    </>
  );
}
