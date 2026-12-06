import Link from "next/link";
import { CalendarDays, MapPin, Monitor } from "lucide-react";
import { CoverImage } from "@/components/ui/Media";
import { Badge, SampleBadge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { eventFormatLabel, eventTypeLabel } from "@/lib/constants";
import type { EventItem } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/utils";

export function EventDateBlock({ startsAt, timezone }: { startsAt: string; timezone: string }) {
  const d = new Date(startsAt);
  const day = new Intl.DateTimeFormat("en-IN", { day: "2-digit", timeZone: timezone }).format(d);
  const month = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: timezone }).format(d);
  return (
    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-white text-ink shadow-card">
      <span className="font-display text-2xl font-bold leading-none">{day}</span>
      <span className="mt-1 text-[0.65rem] font-bold uppercase tracking-widest text-brand">{month}</span>
    </div>
  );
}

export function EventCard({ event, past }: { event: EventItem; past?: boolean }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="relative">
        <Link href={`/events/${event.slug}`} tabIndex={-1} aria-hidden>
          <CoverImage src={event.bannerUrl} alt={event.title} variant={past ? "paper" : "dark"} className="aspect-[16/8]" />
        </Link>
        <div className="absolute -bottom-8 left-6">
          <EventDateBlock startsAt={event.startsAt} timezone={event.timezone} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6 pt-11">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{eventTypeLabel(event.eventType)}</Badge>
          <Badge tone="outline">{eventFormatLabel(event.format)}</Badge>
          {event.isSample && <SampleBadge />}
        </div>
        <h3 className="mt-3 text-lg font-bold leading-snug">
          <Link href={`/events/${event.slug}`} className="hover:text-brand">
            {event.title}
          </Link>
        </h3>
        <ul className="mt-3 space-y-1.5 text-sm text-muted">
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-brand" />
            {formatDate(event.startsAt, { timeZone: event.timezone, weekday: "short" })} · {formatTime(event.startsAt, event.timezone)}
          </li>
          <li className="flex items-center gap-2">
            {event.format === "virtual" ? <Monitor className="h-4 w-4 text-brand" /> : <MapPin className="h-4 w-4 text-brand" />}
            {[event.venue, event.city].filter(Boolean).join(", ")}
          </li>
        </ul>
        <div className="mt-auto pt-6">
          {past ? (
            <Link href={`/events/${event.slug}`} className={buttonClasses("outline", "sm", "w-full")}>
              View Event Recap
            </Link>
          ) : event.registrationOpen ? (
            <Link href={`/events/${event.slug}#register`} className={buttonClasses("primary", "sm", "w-full")}>
              Register Now
            </Link>
          ) : (
            <Link href={`/events/${event.slug}`} className={buttonClasses("outline", "sm", "w-full")}>
              View Details
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
