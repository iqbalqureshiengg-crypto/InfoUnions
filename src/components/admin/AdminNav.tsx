"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Award, BadgeCheck, Briefcase, CalendarDays, FileText, Gift, Handshake, HelpCircle, History, SlidersHorizontal, Wallet, Inbox, LayoutDashboard, Mail, Menu, MessageSquare, Settings, Store, UserCog, Users, X, ClipboardList, Tags,
} from "lucide-react";
import { LogoSymbol } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

const ICONS = { Award, BadgeCheck, Briefcase, Gift, Handshake, HelpCircle, History, SlidersHorizontal, Wallet, LayoutDashboard, FileText, CalendarDays, Store, Inbox, Users, Mail, MessageSquare, Settings, UserCog, ClipboardList, Tags };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; exact?: boolean };
export type NavGroup = { title: string; items: NavItem[] };

export function AdminNav({ groups, user, signOutAction }: { groups: NavGroup[]; user: { name: string; role: string }; signOutAction: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (item: NavItem) => (item.href === "/admin" || item.exact ? pathname === item.href : pathname.startsWith(item.href));

  const nav = (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-6" aria-label="Admin">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/40">{g.title}</p>
          <ul className="mt-2 space-y-0.5">
            {g.items.map((item) => {
              const Icon = ICONS[item.icon];
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
                      active(item) ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className={cn("h-4 w-4", active(item) && "text-brand")} />
                    <span className="flex-1">{item.label}</span>
                    {item.badge ? <span className="rounded-full bg-brand px-2 py-0.5 text-[0.65rem] font-bold text-white">{item.badge}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-white/10 p-4">
      <p className="truncate text-sm font-semibold text-white">{user.name}</p>
      <p className="text-xs capitalize text-white/50">{user.role}</p>
      <div className="mt-3 flex gap-2">
        <Link href="/" target="_blank" className="flex-1 rounded-md border border-white/15 px-3 py-1.5 text-center text-xs font-semibold text-white/80 hover:bg-white/5">View site</Link>
        <form action={signOutAction} className="flex-1">
          <button className="w-full rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand">Sign out</button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between bg-ink px-4 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2 text-white">
          <LogoSymbol reversed className="h-7 w-auto" /> <span className="font-display text-sm font-bold">Admin</span>
        </Link>
        <button onClick={() => setOpen((v) => !v)} className="p-2 text-white" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Link href="/admin" className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <LogoSymbol reversed className="h-8 w-auto" />
          <div>
            <p className="font-display text-sm font-bold text-white">InfoUnions</p>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-white/50">Admin dashboard</p>
          </div>
        </Link>
        {nav}
        {footer}
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-ink/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
    </>
  );
}
