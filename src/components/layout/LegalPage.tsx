import { Container, PageHero } from "@/components/ui/Layout";
import { Markdown } from "@/components/news/Markdown";

export function LegalPage({ title, body, draft = true }: { title: string; body: string; draft?: boolean }) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} />
      <Container className="max-w-3xl py-14">
        {draft && <p className="mb-8 rounded-lg border border-dashed border-brand/40 bg-brand-tint px-4 py-3 text-sm text-ink">
          <strong>Draft template.</strong> This page is a starting point written for the InfoUnions MVP. Please have it reviewed by a
          qualified legal adviser (including for India&apos;s Digital Personal Data Protection Act, 2023) before launch.
        </p>}
        <Markdown>{body}</Markdown>
      </Container>
    </>
  );
}
