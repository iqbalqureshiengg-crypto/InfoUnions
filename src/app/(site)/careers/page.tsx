import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/Layout";
import { JobApplicationForm } from "@/components/forms/JobApplicationForm";
import { Markdown } from "@/components/news/Markdown";
import { getJobOpenings } from "@/lib/data/careers";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Join Our Team",
  description: "Work with InfoUnions. See open roles or send us your profile.",
  alternates: { canonical: "/careers" },
};

export default async function CareersPage() {
  const openings = await getJobOpenings();
  return (
    <>
      <PageHero
        eyebrow="Careers"
        title="Join our team"
        description="InfoUnions connects technology leaders and solution providers through media, community events and a marketplace. If you'd like to help build it, we'd like to hear from you."
      />

      {openings && openings.length > 0 && (
        <Section tone="paper">
          <SectionHeading eyebrow="Open roles" title="Roles we're hiring for" />
          <ul className="space-y-4">
            {openings.map((o) => (
              <li key={o.id} className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-xl font-bold">{o.title}</h3>
                    <p className="mt-1 text-sm text-muted">{[o.location, o.employmentType].filter(Boolean).join(" · ")}</p>
                  </div>
                  <ButtonLink href={`/careers?role=${o.id}#apply`} variant="dark" className="self-start">Apply <ArrowRight className="h-4 w-4" /></ButtonLink>
                </div>
                <div className="mt-5"><Markdown>{o.description}</Markdown></div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <section id="apply" className="scroll-mt-24 py-16 sm:py-24">
        {openings ? (
          <Container className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Apply"
                title={openings.length ? "Send your application" : "Send us your profile"}
                description={openings.length
                  ? "Choose a role above, or send a general application if none of them fits."
                  : "We don't have specific roles listed right now. Tell us what you do, and we'll get in touch if there's a suitable role."}
              />
              <p className="text-sm leading-6 text-ink-soft">Only our administrators can open your application and CV.</p>
            </div>
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10">
                <Suspense>
                  <JobApplicationForm openings={openings.map(({ id, title }) => ({ id, title }))} />
                </Suspense>
              </div>
            </div>
          </Container>
        ) : (
          <Container><EmptyState title="Applications open soon" description="Please check back shortly, or contact us." action={<ButtonLink href="/contact">Contact us</ButtonLink>} /></Container>
        )}
      </section>
    </>
  );
}
