import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageTitle({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Card({ title, action, children, className, id }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("rounded-2xl border border-line bg-white p-5 sm:p-6", className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, icon: Icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="flex items-center gap-2 text-xs font-semibold text-muted">{Icon && <Icon className="h-4 w-4 text-brand" aria-hidden />}{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Progress({ percent, label, dark }: { percent: number; label: string; dark?: boolean }) {
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("h-2 overflow-hidden rounded-full", dark ? "bg-white/15" : "bg-paper-dark")}>
      <div className="h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${p}%` }} />
    </div>
  );
}

const STRONG = ["validated", "verified", "completed", "approved", "delivered", "credited", "announced"];
const ATTENTION = ["disputed", "awaiting", "confirmed_by_vendor", "awaiting_details", "flagged", "open"];
const QUIET = ["rejected", "cancelled", "insufficient", "reversed", "hidden", "ended"];
export function Status({ value, label }: { value: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
        STRONG.includes(value) ? "bg-ink text-white" : ATTENTION.includes(value) ? "bg-brand-tint text-brand-dark" : QUIET.includes(value) ? "border border-line text-muted" : "bg-paper-dark text-ink",
      )}
    >
      {label ?? value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}
    </span>
  );
}

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl bg-paper px-5 py-8 text-center text-sm text-muted">
      <p>{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
