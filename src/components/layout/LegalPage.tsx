import { Container, PageHero } from "@/components/ui/Layout";
import { Markdown } from "@/components/news/Markdown";

export function LegalPage({ title, body, draft = false }: { title: string; body: string; draft?: boolean }) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} />
      <Container className="max-w-3xl py-14">
        {draft && <p className="mb-8 rounded-lg border border-dashed border-brand/40 bg-brand-tint px-4 py-3 text-sm text-ink">
          <strong>Draft terms.</strong> These terms may still change. We&apos;ll publish the final version here before redemptions open.
        </p>}
        <Markdown>{body}</Markdown>
      </Container>
    </>
  );
}
