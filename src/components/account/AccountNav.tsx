"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Award, Building2, CalendarDays, Gift, HelpCircle, Inbox, LayoutDashboard, LogOut, ShieldCheck, Trophy, User, UserPlus, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { LayoutDashboard, Wallet, CalendarDays, Inbox, Users, HelpCircle, UserPlus, Award, Trophy, Gift, User, ShieldCheck, Building2 };
export type AccountNavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number };

/** Sidebar on desktop; a sideways-scrolling row of tabs on phones and tablets. */
export function AccountNav({ items, name, detail, root, signOut }: { items: AccountNavItem[]; name: string; detail: string; root: string; signOut: () => Promise<void> }) {
  const pathname = usePathname();
  const current = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = current.current;
    const row = el?.closest("ul");
    if (el && row) row.scrollLeft = el.offsetLeft - 20;
  }, [pathname]);
  return (
    <div className="lg:sticky lg:top-28">
      <div className="flex items-center justify-between gap-3 lg:mb-4 lg:block lg:border-b lg:border-line lg:pb-4">
        <div className="min-w-0">
          <p className="truncate font-display font-bold">{name}</p>
          <p className="truncate text-xs text-muted">{detail}</p>
        </div>
        <form action={signOut} className="shrink-0 lg:hidden"><button className="flex min-h-11 items-center gap-1.5 px-2 text-sm font-medium text-muted hover:text-brand"><LogOut className="h-4 w-4" /> Sign out</button></form>
      </div>
      <nav aria-label="Account">
        <ul className="relative -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-0 lg:block lg:space-y-0.5 lg:px-0 lg:pb-0">
          {items.map((i) => {
            const Icon = ICONS[i.icon];
            const active = i.href === root ? pathname === root : pathname.startsWith(i.href);
            return (
              <li key={i.href} className="shrink-0">
                <Link
                  href={i.href}
                  ref={active ? current : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition lg:min-h-10 lg:rounded-md lg:border-transparent lg:px-3",
                    active ? "border-ink bg-ink text-white" : "border-line bg-white text-stone hover:text-ink lg:bg-transparent lg:hover:bg-paper",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden /> {i.label}
                  {i.badge ? <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{i.badge}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <form action={signOut} className="mt-4 hidden border-t border-line pt-4 lg:block"><button className="flex items-center gap-2.5 px-3 text-sm font-medium text-muted hover:text-brand"><LogOut className="h-4 w-4" /> Sign out</button></form>
    </div>
  );
}
