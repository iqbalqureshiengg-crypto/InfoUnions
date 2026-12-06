import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Container, PageHero } from "@/components/ui/Layout";
import { ContactForm } from "@/components/forms/ContactForm";
import { getSiteSettings } from "@/lib/data/settings";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with InfoUnions about partnerships, events, the marketplace, media or general enquiries.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { contact } = await getSiteSettings();
  const items = [
    { icon: Mail, label: "Email", value: contact.email, href: contact.email ? `mailto:${contact.email}` : undefined },
    { icon: Mail, label: "Partnerships", value: contact.partnerships_email, href: contact.partnerships_email ? `mailto:${contact.partnerships_email}` : undefined },
    { icon: Phone, label: "Phone", value: contact.phone, href: contact.phone ? `tel:${contact.phone.replace(/\s/g, "")}` : undefined },
    { icon: MapPin, label: "Office", value: contact.address },
    { icon: Clock, label: "Business hours", value: contact.business_hours },
  ].filter((i) => i.value);

  return (
    <>
      <PageHero eyebrow="Contact Us" title="Let's talk" description="Questions about events, partnerships, the marketplace or media? Send us a message and the right person will respond." />
      <Container className="grid gap-12 py-14 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="rounded-2xl bg-paper p-6">
            <h2 className="text-lg font-bold">Contact details</h2>
            {items.length ? (
              <ul className="mt-5 space-y-4">
                {items.map((i) => (
                  <li key={i.label} className="flex gap-3 text-sm">
                    <i.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <div>
                      <p className="text-xs text-muted">{i.label}</p>
                      {i.href ? <a href={i.href} className="font-medium hover:text-brand">{i.value}</a> : <p className="whitespace-pre-line font-medium">{i.value}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Please use the form and our team will respond by email.</p>
            )}
          </div>
        </aside>
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10">
            <ContactForm />
          </div>
        </div>
      </Container>
    </>
  );
}
