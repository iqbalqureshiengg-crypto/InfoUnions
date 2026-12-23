import type { Metadata } from "next";
import Link from "next/link";
import { LogoHorizontal } from "@/components/brand/Logo";

// No analytics here: these addresses can carry one-time sign-in links.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-paper px-4 py-12 sm:justify-center">
      <div className="w-full max-w-lg">
        <Link href="/" className="mx-auto block w-fit" aria-label="Back to the website"><LogoHorizontal className="h-12 w-auto" /></Link>
        <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">{children}</div>
      </div>
    </main>
  );
}
