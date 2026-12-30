import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { Container, PageHero } from "@/components/ui/Layout";
import { VendorApplicationForm } from "@/components/forms/VendorApplicationForm";
import { getVendorCategories } from "@/lib/data/marketplace";
import { VENDOR_CATEGORY_GROUPS } from "@/lib/reference-data";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "List Your Company",
  description: "Apply to list your technology company on the InfoUnize Marketplace and reach enterprise technology decision-makers.",
  alternates: { canonical: "/marketplace/list-your-company" },
};

const benefits = [
  "A dedicated company profile in the InfoUnize Marketplace",
  "Discoverability by technology category, solution and location",
  "Qualified business inquiries, reviewed by InfoUnize before they reach you",
  "Visibility within a community of technology leaders",
];

export default async function ListYourCompanyPage() {
  const categories = await getVendorCategories();
  return (
    <>
      <PageHero
        eyebrow="For OEMs and solution providers"
        title="Get Your Technology Solutions Discovered."
        description="Apply to list your company on the InfoUnize Marketplace. Our team reviews every application before a profile is published."
      />
      <Container className="grid gap-12 py-14 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="rounded-2xl bg-paper p-6 lg:sticky lg:top-28">
            <h2 className="text-lg font-bold">What you get</h2>
            <ul className="mt-4 space-y-3">
              {benefits.map((b) => (
                <li key={b} className="flex gap-3 text-sm leading-6 text-ink-soft">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {b}
                </li>
              ))}
            </ul>
            <h2 className="mt-8 text-lg font-bold">How approval works</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-ink-soft">
              <li>Submit the application.</li>
              <li>Our team verifies your company details.</li>
              <li>Once approved, your profile goes live and can receive inquiries.</li>
            </ol>
          </div>
        </aside>
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10">
            <VendorApplicationForm categories={categories} groups={VENDOR_CATEGORY_GROUPS} />
          </div>
        </div>
      </Container>
    </>
  );
}
