import type { ReactNode } from "react";
import { LogoSymbol } from "@/components/brand/Logo";

export function EmptyState({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white px-6 py-16 text-center">
      <LogoSymbol className="h-10 w-auto opacity-80" title="" />
      <h3 className="mt-5 text-lg font-semibold">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "error" | "success" }) {
  const tones = {
    info: "border-line bg-paper text-ink-soft",
    warning: "border-brand/30 bg-brand-tint text-ink",
    error: "border-brand bg-brand-tint text-brand-dark",
    success: "border-ink/20 bg-white text-ink",
  };
  return <div className={`rounded-lg border px-4 py-3 text-sm leading-6 ${tones[tone]}`}>{children}</div>;
}
