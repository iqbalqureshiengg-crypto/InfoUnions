import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "brand" | "dark" | "outline" | "success" | "warning";

const tones: Record<Tone, string> = {
  neutral: "bg-paper text-stone",
  brand: "bg-brand-tint text-brand-dark",
  dark: "bg-ink text-white",
  outline: "border border-line text-stone bg-white",
  success: "bg-ink text-white",
  warning: "bg-paper-dark text-ink",
};

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Clearly marks demonstration content. */
export function SampleBadge({ className }: { className?: string }) {
  return (
    <span
      title="Demonstration content. Not real."
      className={cn(
        "inline-flex items-center rounded-full border border-dashed border-brand/50 bg-white px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-brand",
        className,
      )}
    >
      Sample
    </span>
  );
}
