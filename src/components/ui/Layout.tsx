import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 sm:px-8", className)}>{children}</div>;
}

export function Section({
  className,
  children,
  tone = "white",
  id,
}: {
  className?: string;
  children: ReactNode;
  tone?: "white" | "paper" | "ink";
  id?: string;
}) {
  const tones = { white: "bg-white", paper: "bg-paper", ink: "bg-ink text-white" };
  return (
    <section id={id} className={cn("py-16 sm:py-24", tones[tone], className)}>
      <Container>{children}</Container>
    </section>
  );
}

export function Eyebrow({ children, className, light }: { children: ReactNode; className?: string; light?: boolean }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]",
        light ? "text-white/70" : "text-brand",
        className,
      )}
    >
      <span className="h-px w-6 bg-brand" aria-hidden />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  light,
  as: As = "h2",
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  light?: boolean;
  as?: "h1" | "h2";
}) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-6 sm:mb-12",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
      )}
    >
      <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
        {eyebrow && <Eyebrow light={light}>{eyebrow}</Eyebrow>}
        <As className={cn("mt-3 text-3xl font-bold leading-tight sm:text-4xl", light && "text-white")}>{title}</As>
        {description && (
          <p className={cn("mt-4 text-base leading-7 sm:text-lg", light ? "text-white/70" : "text-muted")}>{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <div className="bg-grid-dark absolute inset-0 opacity-70" aria-hidden />
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/25 blur-3xl" aria-hidden />
      <Container className="relative py-16 sm:py-20">
        {eyebrow && <Eyebrow light>{eyebrow}</Eyebrow>}
        <h1 className="mt-4 max-w-4xl text-4xl font-bold leading-[1.1] text-white sm:text-5xl">{title}</h1>
        {description && <p className="mt-5 max-w-3xl text-lg leading-8 text-white/75">{description}</p>}
        {children && <div className="mt-8">{children}</div>}
      </Container>
    </section>
  );
}
