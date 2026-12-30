import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/brand";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, Clock, Mail, MapPin, Monitor, Phone, Users } from "lucide-react";
import { Container } from "@/components/ui/Layout";
import { CoverImage } from "@/components/ui/Media";
import { Badge, SampleBadge } from "@/components/ui/Badge";
import { Markdown } from "@/components/news/Markdown";
import { ShareButtons } from "@/components/news/ShareButtons";
import { EventRegistrationForm } from "@/components/forms/EventRegistrationForm";
import { getEventBySlug, getRegistrableEvents, isUpcoming } from "@/lib/data/events";
import { getSiteSettings } from "@/lib/data/settings";
import { eventFormatLabel, eventTypeLabel } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { formatDate, formatTime, initials } from "@/lib/utils";

export const revalidate = 300;

// Pages are generated on first visit, then cached and refreshed every 5 minutes
// (or immediately when the content is edited in the admin dashboard).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "Event not found" };
  return {
    title: event.title,
    description: event.summary ?? undefined,
    alternates: { canonical: `/events/${event.slug}` },
    robots: event.isSample ? { index: false } : undefined,
    openGraph: { title: event.title, description: event.summary ?? undefined, images: [event.bannerUrl || SHARE_IMAGE] },
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const [registrable, settings] = await Promise.all([getRegistrableEvents(), getSiteSettings()]);
  const upcoming = isUpcoming(event);
  const canRegister = upcoming && event.registrationOpen;
  const url = `${siteUrl}/events/${event.slug}`;
  const contactEmail = event.contactEmail || settings.contact.email;
  const contactPhone = event.contactPhone || settings.contact.phone;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.summary,
    startDate: event.startsAt,
    endDate: event.endsAt ?? undefined,
    eventAttendanceMode:
      event.format === "virtual"
        ? "https://schema.org/OnlineEventAttendanceMode"
        : event.format === "hybrid"
          ? "https://schema.org/MixedEventAttendanceMode"
          : "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: event.venue, address: [event.venueAddress, event.city].filter(Boolean).join(", ") },
    organizer: { "@type": "Organization", name: "InfoUnize", url: siteUrl },
  };

  return (
    <>
      {!event.isSample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <section className="relative bg-ink text-white">
        <CoverImage src={event.bannerUrl} alt={event.title} className="absolute inset-0 opacity-60" sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/40" aria-hidden />
        <Container className="relative py-14 sm:py-20">
          <Link href="/events" className="inline-flex items-center gap-1 text-sm font-medium text-white/70 hover:text-white">
            <ChevronLeft className="h-4 w-4" /> All events
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{eventTypeLabel(event.eventType)}</Badge>
            <Badge tone="dark" className="border border-white/20">{eventFormatLabel(event.format)}</Badge>
            {!upcoming && <Badge tone="dark" className="border border-white/20">Past event</Badge>}
            {event.isSample && <SampleBadge />}
          </div>
          <h1 className="mt-5 max-w-4xl text-3xl font-bold leading-tight text-white sm:text-5xl">{event.title}</h1>
          {event.summary && <p className="mt-4 max-w-3xl text-lg text-white/75">{event.summary}</p>}
          <div className="mt-8 grid max-w-3xl gap-4 text-sm sm:grid-cols-3">
            <Fact icon={CalendarDays} label="Date">{formatDate(event.startsAt, { timeZone: event.timezone, weekday: "long", month: "long" })}</Fact>
            <Fact icon={Clock} label="Time">
              {formatTime(event.startsAt, event.timezone)}
              {event.endsAt ? ` – ${formatTime(event.endsAt, event.timezone)}` : ""} {event.timezone === "Asia/Kolkata" ? "IST" : event.timezone}
            </Fact>
            <Fact icon={event.format === "virtual" ? Monitor : MapPin} label="Venue">{[event.venue, event.city].filter(Boolean).join(", ")}</Fact>
          </div>
          {canRegister && (
            <a href="#register" className="mt-8 inline-flex items-center rounded-md bg-brand px-6 py-3.5 text-sm font-semibold text-white hover:bg-brand-dark">
              Register for this event
            </a>
          )}
        </Container>
      </section>

      <Container className="grid gap-12 py-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="text-2xl font-bold">About this event</h2>
          <div className="mt-6">
            <Markdown>{event.description || event.summary || ""}</Markdown>
          </div>

          {event.agenda.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-bold">Agenda</h2>
              <ol className="mt-6 border-l-2 border-line">
                {event.agenda.map((item, i) => (
                  <li key={i} className="relative pb-6 pl-6 last:pb-0">
                    <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand" aria-hidden />
                    <p className="text-xs font-bold uppercase tracking-wider text-brand">{item.time}</p>
                    <p className="mt-1 font-semibold">{item.title}</p>
                    {item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {event.speakers.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-bold">Speakers</h2>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {event.speakers.map((s, i) => (
                  <li key={i} className="flex items-center gap-4 rounded-xl border border-line p-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink font-display font-bold text-white">
                      {/to be announced/i.test(s.name) ? <Users className="h-5 w-5" /> : initials(s.name)}
                    </span>
                    <div>
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-sm text-muted">{[s.designation, s.company].filter(Boolean).join(", ")}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-12 rounded-xl bg-paper p-6">
            <h2 className="text-lg font-bold">Venue & contact</h2>
            <ul className="mt-4 space-y-2 text-sm text-ink-soft">
              <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 text-brand" /> {[event.venue, event.venueAddress, event.city].filter(Boolean).join(", ")}</li>
              {event.virtualLinkNote && <li className="flex gap-2"><Monitor className="mt-0.5 h-4 w-4 text-brand" /> {event.virtualLinkNote}</li>}
              {contactEmail && <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 text-brand" /> <a href={`mailto:${contactEmail}`} className="hover:text-brand">{contactEmail}</a></li>}
              {contactPhone && <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 text-brand" /> {contactPhone}</li>}
              {!contactEmail && !contactPhone && (
                <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 text-brand" /> <Link href="/contact" className="hover:text-brand">Contact the InfoUnize team</Link></li>
              )}
            </ul>
          </section>
          <div className="mt-8">
            <ShareButtons url={url} title={event.title} />
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div id="register" className="scroll-mt-28 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8 lg:sticky lg:top-28">
            {canRegister ? (
              <>
                <h2 className="text-xl font-bold">Register your interest</h2>
                <p className="mb-6 mt-2 text-sm text-muted">Places are limited and confirmed by the InfoUnize team.</p>
                <EventRegistrationForm
                  events={registrable.some((e) => e.id === event.id) ? registrable : [{ id: event.id, title: event.title, startsAt: event.startsAt, city: event.city }, ...registrable]}
                  defaultEventId={event.id}
                />
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold">{upcoming ? "Registration is closed" : "This event has ended"}</h2>
                <p className="mt-2 text-sm text-muted">
                  {upcoming ? "Registration for this event is currently closed." : "Thank you to everyone who took part."} See what&apos;s coming up next.
                </p>
                <Link href="/events" className="mt-6 inline-flex rounded-md bg-ink px-5 py-2.5 text-sm font-semibold text-white">Upcoming events</Link>
              </>
            )}
          </div>
        </aside>
      </Container>
    </>
  );
}

function Fact({ icon: Icon, label, children }: { icon: typeof CalendarDays; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
      <div>
        <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-white/50">{label}</p>
        <p className="mt-0.5 font-medium text-white">{children}</p>
      </div>
    </div>
  );
}
