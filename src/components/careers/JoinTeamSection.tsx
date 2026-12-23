import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow, Section } from "@/components/ui/Layout";
import { getJobOpenings } from "@/lib/data/careers";
import { BRAND } from "@/lib/constants";

/** "Join our team" invitation for any page. Renders nothing until applications can be saved. */
export async function JoinTeamSection({ tone = "white" }: { tone?: "white" | "paper" }) {
  const openings = await getJobOpenings();
  if (!openings) return null;
  return (
    <Section tone={tone} id="join-our-team">
      <div className="relative overflow-hidden rounded-2xl bg-ink p-8 text-white sm:p-12">
        <div className="bg-grid-dark absolute inset-0" aria-hidden />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <Eyebrow light>Careers</Eyebrow>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-white sm:text-4xl">Join our team</h2>
            <p className="mt-4 text-lg leading-8 text-white/75">
              {openings.length
                ? `We're hiring. See the open roles at ${BRAND.name}, or tell us where you'd fit in.`
                : `Want to work on events, technology news and a marketplace for enterprise technology? Tell us about yourself and where you'd fit in.`}
            </p>
          </div>
          <ButtonLink href="/careers" size="lg" className="self-start lg:self-auto">
            {openings.length ? "See open roles" : "Send your profile"} <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}
