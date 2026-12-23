"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, UserRound, X } from "lucide-react";
import { LogoHorizontal, LogoSymbol } from "@/components/brand/Logo";
import { PointsCoin, PointsWordmark } from "@/components/rewards/InfoPoints";
import { ButtonLink } from "@/components/ui/Button";
import { MAIN_NAV, BRAND } from "@/lib/constants";
import { REWARDS } from "@/lib/rewards/config";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** showRewards adds the member account links once the rewards programme is switched on. */
export function SiteHeader({ showRewards = false }: { showRewards?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Close the mobile menu after navigating to another page.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
    <header
      className={cn(
        "sticky top-0 z-50 border-b bg-white/95 backdrop-blur transition-shadow",
        scrolled ? "border-line shadow-[0_6px_24px_-18px_rgba(17,17,17,0.5)]" : "border-transparent",
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" className="shrink-0" aria-label="InfoUnions home">
          <LogoHorizontal className="h-10 w-auto sm:h-11" />
        </Link>

        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={cn(
                    "relative whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(pathname, item.href) ? "text-ink" : "text-stone hover:text-ink",
                  )}
                >
                  {item.label}
                  {isActive(pathname, item.href) && (
                    <span className="absolute inset-x-3 -bottom-[17px] h-0.5 bg-brand" aria-hidden />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          <ButtonLink href="/partner" variant="outline" size="sm">
            Partner With Us
          </ButtonLink>
          <ButtonLink href="/marketplace" size="sm">
            Explore Solutions
          </ButtonLink>
          {showRewards && (
            <Link href="/account" aria-label={`My account and ${REWARDS.currency}`} title={`My account and ${REWARDS.currency}`} className="relative ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:border-ink">
              <UserRound className="h-5 w-5" aria-hidden />
              <span className="absolute -bottom-1 -right-1 flex rounded-full ring-2 ring-white"><PointsCoin className="h-5 w-5" /></span>
            </Link>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-paper xl:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
    </header>

      {/* Mobile menu (outside <header>: its backdrop blur would otherwise trap this fixed panel) */}
      <div
        id="mobile-menu"
        className={cn(
          "fixed inset-x-0 bottom-0 top-[72px] z-40 flex flex-col bg-ink text-white transition-all duration-300 xl:hidden",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0",
        )}
      >
        <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <nav aria-label="Mobile" className="relative flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          <ul className="space-y-1">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-3.5 font-display text-lg font-semibold",
                    isActive(pathname, item.href) ? "bg-white/10 text-white" : "text-white/80 hover:bg-white/5",
                  )}
                >
                  {item.label}
                  <ArrowRight className={cn("h-4 w-4", isActive(pathname, item.href) ? "text-brand" : "text-white/30")} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <ButtonLink href="/marketplace" size="lg">
              Explore Solutions
            </ButtonLink>
            <ButtonLink href="/partner" variant="outline-light" size="lg">
              Partner With Us
            </ButtonLink>
          </div>
          {showRewards && (
            <div className="mt-6 grid gap-1 border-t border-white/10 pt-6 sm:grid-cols-2">
              <Link href="/account" className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold text-white hover:bg-white/5"><UserRound className="h-5 w-5 text-brand" aria-hidden /> My account</Link>
              <Link href="/rewards" className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold text-white hover:bg-white/5"><PointsCoin className="h-6 w-6" /> <PointsWordmark dark /></Link>
            </div>
          )}
        </nav>
        <div className="relative flex items-center gap-3 border-t border-white/10 px-5 py-5 sm:px-8">
          <LogoSymbol reversed className="h-8 w-auto" />
          <span className="text-[0.65rem] font-semibold tracking-[0.22em] text-white/60">{BRAND.tagline}</span>
        </div>
      </div>
    </>
  );
}
