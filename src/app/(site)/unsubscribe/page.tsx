import type { Metadata } from "next";
import Link from "next/link";
import { UnsubscribeForm } from "@/components/forms/UnsubscribeForm";
import { Container, PageHero } from "@/components/ui/Layout";
import { CONSENT } from "@/lib/consent";

export const metadata: Metadata = { title: "Unsubscribe", alternates: { canonical: "/unsubscribe" }, robots: { index: false } };

export default function UnsubscribePage() {
  return (
    <>
      <PageHero eyebrow="Your privacy" title="Unsubscribe" />
      <Container className="max-w-xl py-14">
        <p className="mb-6 text-sm leading-6 text-ink-soft">{CONSENT.unsubscribe}</p>
        <UnsubscribeForm />
        <p className="mt-8 border-t border-line pt-5 text-sm text-muted">Have an account? You can also change this, or delete your account, under <Link href="/account/privacy" className="font-medium text-brand underline">Privacy in your account</Link>.</p>
      </Container>
    </>
  );
}
