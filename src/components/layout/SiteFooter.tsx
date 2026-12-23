import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { LogoHorizontal, LogoSymbol } from "@/components/brand/Logo";
import { BRAND, MAIN_NAV } from "@/lib/constants";
import { DEFAULT_VENDOR_CATEGORIES, FEATURED_MARKETPLACE_CATEGORIES } from "@/lib/reference-data";
import { REWARDS } from "@/lib/rewards/config";
import type { SiteSettings } from "@/lib/types";
import { SOCIAL_LABELS, SocialIcon } from "./SocialIcons";

const footerCategories = FEATURED_MARKETPLACE_CATEGORIES.map((slug) => DEFAULT_VENDOR_CATEGORIES.find((c) => c.slug === slug)!).filter(Boolean);

export function SiteFooter({ settings, showRewards = false, showCareers = false }: { settings: SiteSettings; showRewards?: boolean; showCareers?: boolean }) {
  const { contact, social } = settings;
  const socials = Object.entries(social).filter(([, url]) => Boolean(url));
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" aria-label="InfoUnions home" className="inline-block">
              <LogoHorizontal className="h-12 w-auto" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6 text-muted">
              A technology leadership ecosystem for media, community, events and enterprise solution discovery.
            </p>
            <p className="mt-4 text-xs font-bold tracking-[0.2em] text-ink">{BRAND.secondary}</p>
            {socials.length > 0 && (
              <ul className="mt-6 flex gap-2" aria-label="Social media">
                {socials.map(([key, url]) => (
                  <li key={key}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={SOCIAL_LABELS[key] ?? key}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:border-brand hover:bg-brand hover:text-white"
                    >
                      <SocialIcon name={key} className="h-4 w-4" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid gap-10 sm:grid-cols-3 lg:col-span-8">
            <FooterColumn title="Explore">
              {MAIN_NAV.map((item) => (
                <FooterLink key={item.href} href={item.href}>
                  {item.label}
                </FooterLink>
              ))}
            </FooterColumn>
            <FooterColumn title="Marketplace">
              {footerCategories.map((c) => (
                <FooterLink key={c.slug} href={`/marketplace/search?category=${c.slug}`}>
                  {c.name}
                </FooterLink>
              ))}
              <FooterLink href="/marketplace/list-your-company">List Your Company</FooterLink>
            </FooterColumn>
            <div>
              <FooterColumn title="Get in touch">
                <FooterLink href="/partner">Partner With Us</FooterLink>
                <FooterLink href="/community#apply">Join the Community</FooterLink>
                {showCareers && <FooterLink href="/careers">Join Our Team</FooterLink>}
                <FooterLink href="/contact">Contact Us</FooterLink>
                {showRewards && <FooterLink href="/rewards">{REWARDS.currency}</FooterLink>}
                {showRewards && <FooterLink href="/vendor-portal">Vendor Portal</FooterLink>}
              </FooterColumn>
              <ul className="mt-6 space-y-3 text-sm text-muted">
                {contact.email && (
                  <li className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <a href={`mailto:${contact.email}`} className="hover:text-ink">{contact.email}</a>
                  </li>
                )}
                {contact.phone && (
                  <li className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-ink">{contact.phone}</a>
                  </li>
                )}
                {contact.address && (
                  <li className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span className="whitespace-pre-line">{contact.address}</span>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-ink text-white/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 text-xs sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <LogoSymbol reversed className="h-6 w-auto" title="InfoUnions" />
            <span>© {year} InfoUnions. All rights reserved.</span>
          </div>
          <span className="font-semibold tracking-[0.22em] text-white/50">{BRAND.tagline}</span>
          <nav aria-label="Legal" className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white">Terms of Use</Link>
            <Link href="/unsubscribe" className="hover:text-white">Unsubscribe</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-ink">{title}</h2>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm text-muted transition-colors hover:text-brand">
        {children}
      </Link>
    </li>
  );
}
