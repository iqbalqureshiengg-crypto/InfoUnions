import Link from "next/link";
import { Globe, MapPin } from "lucide-react";
import { VendorLogo } from "@/components/ui/Media";
import { Badge, SampleBadge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import type { Vendor } from "@/lib/types";
import { websiteHost } from "@/lib/utils";

export function NotRated() {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted" title="Ratings will appear only after genuine, verified reviews are collected.">
      Not yet rated
    </span>
  );
}

export function VendorCard({ vendor }: { vendor: Vendor }) {
  return (
    <article className="flex h-full flex-col rounded-xl border border-line bg-white p-6 shadow-card transition duration-300 hover:shadow-card-hover">
      <div className="flex items-start gap-4">
        <VendorLogo src={vendor.logoUrl} name={vendor.name} className="h-14 w-14 shrink-0 text-lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold leading-tight">
              <Link href={`/marketplace/vendors/${vendor.slug}`} className="hover:text-brand">
                {vendor.name}
              </Link>
            </h3>
            {vendor.isSample && <SampleBadge />}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {vendor.headquarters && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {vendor.headquarters}
              </span>
            )}
            <NotRated />
          </div>
        </div>
      </div>

      {vendor.shortDescription && <p className="mt-4 line-clamp-3 text-sm leading-6 text-ink-soft">{vendor.shortDescription}</p>}

      {vendor.solutions.length > 0 && (
        <div className="mt-4">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted">Solutions offered</p>
          <ul className="mt-1.5 space-y-1 text-sm">
            {vendor.solutions.slice(0, 3).map((s) => (
              <li key={s.id} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                {s.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {vendor.categories.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technology categories">
          {vendor.categories.slice(0, 4).map((c) => (
            <li key={c.id}>
              <Link href={`/marketplace/search?category=${c.slug}`}>
                <Badge tone="neutral" className="hover:bg-paper-dark">{c.name}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-6">
        {vendor.website && (
          <a href={vendor.website} target="_blank" rel="noopener noreferrer nofollow" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-brand">
            <Globe className="h-3.5 w-3.5" /> {websiteHost(vendor.website)}
          </a>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Link href={`/marketplace/vendors/${vendor.slug}`} className={buttonClasses("outline", "sm")}>
            View Profile
          </Link>
          <Link href={`/marketplace/vendors/${vendor.slug}#send-inquiry`} className={buttonClasses("primary", "sm")}>
            Send Inquiry
          </Link>
        </div>
      </div>
    </article>
  );
}
