import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ChevronLeft className="h-4 w-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Panel({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={cn("rounded-xl border border-line bg-white", className)}>
      {title && (
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-sm font-bold">{title}</h2>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line bg-paper/60 text-xs uppercase tracking-wider text-muted">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-12 text-center text-sm text-muted">Nothing here yet.</p>}
    </div>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-top", className)}>{children}</td>;
}

const pill: Record<string, string> = {
  new: "bg-brand text-white",
  pending: "bg-brand text-white",
  under_review: "bg-brand-tint text-brand-dark",
  reviewing: "bg-brand-tint text-brand-dark",
  shortlisted: "bg-ink text-white",
  hired: "bg-ink text-white",
  qualified: "bg-ink text-white",
  forwarded: "bg-ink text-white",
  in_progress: "bg-paper-dark text-ink",
  approved: "bg-ink text-white",
  published: "bg-ink text-white",
  confirmed: "bg-ink text-white",
  attended: "bg-ink text-white",
  subscribed: "bg-ink text-white",
  read: "bg-paper-dark text-ink",
  closed: "bg-paper-dark text-stone",
  draft: "bg-paper-dark text-stone",
  rejected: "border border-line text-muted",
  declined: "border border-line text-muted",
  cancelled: "border border-line text-muted",
  archived: "border border-line text-muted",
  unsubscribed: "border border-line text-muted",
  suspended: "border border-line text-muted",
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", pill[status] ?? "bg-paper text-stone")}>
      {label ?? status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}
    </span>
  );
}

export function FilterBar({ children, action }: { children: ReactNode; action: string }) {
  return (
    <form method="get" action={action} className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-line bg-white p-4">
      {children}
      <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white">Apply</button>
      <Link href={action} className="px-2 py-2 text-sm text-muted hover:text-ink">Reset</Link>
    </form>
  );
}

export const filterInput = "rounded-md border border-line bg-white px-3 py-2 text-sm focus:border-ink focus:outline-none";

export function ConfigWarning({ children }: { children: ReactNode }) {
  return <div className="mb-6 rounded-lg border border-brand/30 bg-brand-tint px-4 py-3 text-sm text-ink">{children}</div>;
}
