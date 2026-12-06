"use client";

import { Container } from "@/components/ui/Layout";
import { LogoSymbol } from "@/components/brand/Logo";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <LogoSymbol className="h-14 w-auto" />
      <h1 className="mt-8 text-3xl font-bold">Something went wrong</h1>
      <p className="mt-3 max-w-md text-muted">We couldn&apos;t load this page. Please try again in a moment.</p>
      <button onClick={reset} className="mt-8 rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">
        Try again
      </button>
    </Container>
  );
}
