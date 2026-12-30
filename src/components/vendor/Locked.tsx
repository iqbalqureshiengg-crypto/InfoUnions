import Link from "next/link";
import type { ReactNode } from "react";
import { Lock } from "lucide-react";

/** Stands where something is held back on the Free plan. The hidden value itself is never sent to the page. */
export function Locked({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-paper px-4 py-3 text-sm">
      <span className="flex items-start gap-2.5"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden /> <span>{children}</span></span>
      <Link href="/vendor-portal/premium" className="font-semibold text-brand hover:underline">See Premium</Link>
    </div>
  );
}
