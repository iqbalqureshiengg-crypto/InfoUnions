import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, ChevronLeft, ExternalLink, Globe, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/Layout";
import { VendorLogo } from "@/components/ui/Media";
import { Badge, SampleBadge } from "@/components/ui/Badge";
import { NotRated } from "@/components/marketplace/VendorCard";
import { InquiryDialog } from "@/components/forms/InquiryForm";
import { CountView } from "@/components/marketplace/CountView";
import { Markdown } from "@/components/news/Markdown";
import { getVendorBySlug } from "@/lib/data/marketplace";
import { websiteHost } from "@/lib/utils";

export const revalidate = 300;

// Pages are generated on first visit, then cached and refreshed every 5 minutes
// (or immediately when the content is edited in the admin dashboard).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const vendor = await getVendorBySlug(slug);
  if (!vendor) return { title: "Provider not found" };
  return {
    title: `${vendor.name} — Technology Solutions`,
    description: vendor.shortDescription ?? undefined,
    alternates: { canonical: `/marketplace/vendors/${vendor.slug}` },
    robots: vendor.isSample ? { index: false } : undefined,
  };
}

export default async function VendorPage({ params }: Props) {
  const { slug } = await params;
  const vendor = await getVendorBySlug(slug);
  if (!vendor) notFound();

  const suggestions = Array.from(new Set([...vendor.solutions.map((s) => s.name), ...vendor.categories.map((c) => c.name)]));
  const inquiry = <InquiryDialog vendorId={vendor.id} vendorName={vendor.name} suggestions={suggestions} isSample={vendor.isSample} />;

  return (
    <>
      {!vendor.isSample && <CountView vendorId={vendor.id} />}
      <section className="border-b border-line bg-paper">
        <Container className="py-10 sm:py-14">
          <Link href="/marketplace/search" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
            <ChevronLeft className="h-4 w-4" /> Marketplace
          </Link>
          <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-5">
              <VendorLogo src={vendor.logoUrl} name={vendor.name} className="h-20 w-20 shrink-0 text-2xl sm:h-24 sm:w-24" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-3xl font-bold sm:text-4xl">{vendor.name}</h1>
                  {vendor.isSample && <SampleBadge />}
                </div>
                {vendor.shortDescription && <p className="mt-2 max-w-2xl text-muted">{vendor.shortDescription}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
                  {vendor.headquarters && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand" /> {vendor.headquarters}</span>}
                  {vendor.website && (
                    <a href={vendor.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 hover:text-brand">
                      <Globe className="h-4 w-4 text-brand" /> {websiteHost(vendor.website)}
                    </a>
                  )}
                  <NotRated />
                </div>
              </div>
            </div>
            <div className="w-full lg:w-80">
              <InquiryDialog vendorId={vendor.id} vendorName={vendor.name} suggestions={suggestions} isSample={vendor.isSample} autoOpenFromHash />
            </div>
          </div>
          {vendor.isSample && (
            <p className="mt-6 rounded-lg border border-dashed border-brand/40 bg-white px-4 py-3 text-sm text-ink-soft">
              This is a <strong>fictional sample profile</strong> used to demonstrate the marketplace. It is not a real company.
            </p>
          )}
        </Container>
      </section>

      <Container className="grid gap-12 py-14 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          {vendor.about && (
            <section>
              <h2 className="text-2xl font-bold">About the company</h2>
              <div className="mt-4"><Markdown>{vendor.about}</Markdown></div>
            </section>
          )}
          {vendor.overview && (
            <section>
              <h2 className="text-2xl font-bold">Company overview</h2>
              <div className="mt-4"><Markdown>{vendor.overview}</Markdown></div>
            </section>
          )}
          <section>
            <h2 className="text-2xl font-bold">Products & solutions</h2>
            {vendor.solutions.length ? (
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {vendor.solutions.map((s) => {
                  const cat = vendor.categories.find((c) => c.id === s.categoryId);
                  return (
                    <li key={s.id} className="rounded-xl border border-line p-5">
                      {cat && <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-brand">{cat.name}</p>}
                      <h3 className="mt-1 font-bold">{s.name}</h3>
                      {s.description && <p className="mt-2 text-sm leading-6 text-muted">{s.description}</p>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted">Solution details will be added soon.</p>
            )}
          </section>
          <section>
            <h2 className="text-2xl font-bold">Technology categories</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {vendor.categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/marketplace/search?category=${c.slug}`}>
                    <Badge tone="outline" className="px-3 py-1.5 text-sm hover:border-ink">{c.name}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-line p-6">
            <h2 className="font-bold">Company details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <Detail icon={Building2} label="Company">{vendor.name}</Detail>
              {vendor.headquarters && <Detail icon={MapPin} label="Headquarters">{vendor.headquarters}</Detail>}
              {vendor.website && (
                <Detail icon={Globe} label="Website">
                  <a href={vendor.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-brand">
                    {websiteHost(vendor.website)} <ExternalLink className="h-3 w-3" />
                  </a>
                </Detail>
              )}
              {vendor.publicEmail && <Detail icon={Mail} label="Email"><a href={`mailto:${vendor.publicEmail}`} className="hover:text-brand">{vendor.publicEmail}</a></Detail>}
              {vendor.publicPhone && <Detail icon={Phone} label="Phone">{vendor.publicPhone}</Detail>}
            </dl>
          </div>
          <div className="rounded-2xl bg-ink p-6 text-white lg:sticky lg:top-28">
            <ShieldCheck className="h-7 w-7 text-brand" />
            <h2 className="mt-4 text-lg font-bold text-white">Interested in {vendor.name}?</h2>
            <p className="mb-5 mt-2 text-sm leading-6 text-white/70">
              Send a business inquiry. The InfoUnize team reviews it and connects you with the provider. Your details stay private until then.
            </p>
            {inquiry}
          </div>
        </aside>
      </Container>
    </>
  );
}

function Detail({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
      <div>
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="font-medium text-ink">{children}</dd>
      </div>
    </div>
  );
}
