import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Layout";
import { LogoSymbol } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <LogoSymbol className="h-14 w-auto" />
      <p className="mt-8 font-display text-sm font-bold tracking-[0.2em] text-brand">404</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-muted">It may have been moved or is no longer available.</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink href="/">Go to homepage</ButtonLink>
        <ButtonLink href="/marketplace" variant="outline">Explore Marketplace</ButtonLink>
      </div>
    </Container>
  );
}
