import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileSearch, Handshake, MousePointerClick, ShieldCheck } from "lucide-react";
import { Container, Eyebrow, Section, SectionHeading } from "@/components/ui/Layout";
import { MarketplaceSearchBar } from "@/components/marketplace/SearchBar";
import { CirclesTeaser } from "@/components/marketplace/CirclesTeaser";
import { VendorCard } from "@/components/marketplace/VendorCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCategoryVendorCounts, getRecentVendors, getVendorCategories } from "@/lib/data/marketplace";
import { VENDOR_CATEGORY_GROUPS } from "@/lib/reference-data";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Technology Marketplace",
  description:
    "Explore technology providers, enterprise products and solutions across cybersecurity, artificial intelligence, cloud and digital transformation.",
  alternates: { canonical: "/marketplace" },
};

const steps = [
  { icon: FileSearch, title: "Search", body: "Search by solution, technology category, company name or keyword." },
  { icon: MousePointerClick, title: "Compare profiles", body: "Review each provider's solutions, categories and company details." },
  { icon: ShieldCheck, title: "Send an inquiry", body: "Share your requirement privately. InfoUnize reviews every inquiry." },
  { icon: Handshake, title: "Get connected", body: "Qualified inquiries are forwarded to the provider, who contacts you directly." },
];

export default async function MarketplacePage() {
  const [categories, counts, recent] = await Promise.all([getVendorCategories(), getCategoryVendorCounts(), getRecentVendors(6)]);
  const groups = [...VENDOR_CATEGORY_GROUPS, ...new Set(categories.flatMap((c) => c.groups).filter((g) => !VENDOR_CATEGORY_GROUPS.includes(g as never)))];

  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="bg-grid-dark absolute inset-0" aria-hidden />
        <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <Container className="relative py-20 text-center sm:py-24">
          <Eyebrow light className="justify-center">InfoUnize Marketplace</Eyebrow>
          <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-bold leading-[1.1] text-white sm:text-5xl">
            Discover Technology. Connect with the Right Solutions.
          </h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-white/75">
            Explore technology providers, enterprise products and solutions across cybersecurity, artificial intelligence, cloud and digital transformation.
          </p>
          <div className="mx-auto mt-10 max-w-3xl text-left">
            <MarketplaceSearchBar dark />
            <p className="mt-3 text-center text-xs text-white/50">Search by solution name, technology category, company name or keyword.</p>
          </div>
        </Container>
      </section>

      <Section>
        <SectionHeading eyebrow="Browse" title="Technology categories" description="Choose a category to see the providers offering it." />
        <div className="grid gap-8 lg:grid-cols-2">
          {groups.map((group) => {
            const list = categories.filter((c) => c.groups.includes(group));
            if (!list.length) return null;
            return (
              <div key={group} className="rounded-2xl border border-line p-6 sm:p-8">
                <h3 className="text-lg font-bold">{group}</h3>
                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {list.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`/marketplace/search?category=${c.slug}`}
                        className="group flex items-center justify-between rounded-lg border border-transparent bg-paper px-4 py-3 text-sm font-medium transition hover:border-ink/20 hover:bg-white"
                      >
                        <span>{c.name}</span>
                        <span className="flex items-center gap-2 text-xs text-muted">
                          {counts[c.slug] ? `${counts[c.slug]}` : ""}
                          <ArrowRight className="h-3.5 w-3.5 text-brand opacity-0 transition group-hover:opacity-100" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Section>

      <CirclesTeaser />

      <Section tone="paper">
        <SectionHeading
          eyebrow={recent.length ? "Recently added" : "Now open"}
          title="Technology providers"
          action={<ButtonLink href="/marketplace/search" variant="outline">View all providers</ButtonLink>}
        />
        {recent.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recent.map((v) => (
              <VendorCard key={v.id} vendor={v} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Be among the first companies listed"
            description="OEMs and solution providers can apply now. We review every application before a profile goes live."
            action={<ButtonLink href="/marketplace/list-your-company">List your company</ButtonLink>}
          />
        )}
      </Section>

      <Section>
        <SectionHeading eyebrow="How it works" title="From requirement to the right provider" align="center" />
        <ol className="grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-line p-6">
              <span className="font-display text-sm font-bold text-brand">Step {i + 1}</span>
              <s.icon className="mt-4 h-7 w-7 text-ink" />
              <h3 className="mt-4 font-bold">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <section className="bg-brand py-16 text-white">
        <Container className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-bold text-white">Get Your Technology Solutions Discovered.</h2>
            <p className="mt-2 text-white/85">Apply to list your company. Every listing is reviewed before it goes live.</p>
          </div>
          <ButtonLink href="/marketplace/list-your-company" variant="white" size="lg">
            List Your Company <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}
