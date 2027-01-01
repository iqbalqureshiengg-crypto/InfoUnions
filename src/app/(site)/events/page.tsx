import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Container } from "@/components/ui/Layout";
import { EventCard } from "@/components/events/EventCard";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClasses } from "@/components/ui/Button";
import { getEventCities, getEvents, getFeaturedEvents } from "@/lib/data/events";
import { EVENT_TYPES } from "@/lib/constants";
import { cn, firstParam, toInt } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Events",
  description: "CIO and CISO roundtables, CTO forums, cybersecurity summits, technology roadshows, leadership awards and networking meetups.",
  alternates: { canonical: "/events" },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function EventsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const when = firstParam(sp.when) === "past" ? "past" : "upcoming";
  const type = firstParam(sp.type);
  const city = firstParam(sp.city);
  const q = firstParam(sp.q)?.slice(0, 100);
  const page = toInt(firstParam(sp.page), 1);
  const filtering = Boolean(type || city || q || page > 1 || when === "past");

  const [featured, cities, list] = await Promise.all([
    filtering ? Promise.resolve([]) : getFeaturedEvents(3),
    getEventCities(),
    getEvents({ when, type, city, q, page, pageSize: 9 }),
  ]);

  const selectCls = "w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm focus:border-ink focus:outline-none";

  return (
    <>
      <PageHero
        eyebrow="Events"
        title="Where technology leaders meet"
        description="Roundtables, forums, summits, roadshows, awards and meetups that bring the technology ecosystem together."
      />

      {featured.length > 0 && (
        <section className="bg-paper py-14">
          <Container>
            <h2 className="mb-8 text-2xl font-bold">Featured events</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {featured.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          </Container>
        </section>
      )}

      <Container className="py-14">
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="inline-flex rounded-lg border border-line bg-white p-1" role="tablist" aria-label="Upcoming or past events">
            {(["upcoming", "past"] as const).map((w) => (
              <Link
                key={w}
                role="tab"
                aria-selected={when === w}
                href={w === "upcoming" ? "/events" : "/events?when=past"}
                className={cn("rounded-md px-5 py-2 text-sm font-semibold", when === w ? "bg-ink text-white" : "text-stone hover:text-ink")}
              >
                {w === "upcoming" ? "Upcoming Events" : "Past Events"}
              </Link>
            ))}
          </div>
          <form method="get" action="/events" className="grid gap-3 sm:grid-cols-4 lg:w-[760px]" role="search">
            {when === "past" && <input type="hidden" name="when" value="past" />}
            <label className="sr-only" htmlFor="ev-q">Search events</label>
            <input id="ev-q" name="q" type="search" defaultValue={q} placeholder="Search events…" className={selectCls} />
            <label className="sr-only" htmlFor="ev-type">Event category</label>
            <select id="ev-type" name="type" defaultValue={type ?? ""} className={selectCls}>
              <option value="">All categories</option>
              {EVENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.plural}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="ev-city">City</label>
            <select id="ev-city" name="city" defaultValue={city ?? ""} className={selectCls}>
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button className={buttonClasses("dark", "md")}>Filter</button>
          </form>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          {EVENT_TYPES.map((t) => {
            const active = type === t.value;
            const params = new URLSearchParams();
            if (when === "past") params.set("when", "past");
            if (!active) params.set("type", t.value);
            if (city) params.set("city", city);
            return (
              <Link
                key={t.value}
                href={`/events${params.toString() ? `?${params}` : ""}`}
                className={cn("rounded-full border px-3.5 py-1.5 text-xs font-semibold transition", active ? "border-brand bg-brand text-white" : "border-line text-stone hover:border-ink hover:text-ink")}
              >
                {t.plural}
              </Link>
            );
          })}
        </div>

        {list.items.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list.items.map((e) => (
              <EventCard key={e.id} event={e} past={when === "past"} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={when === "past" ? "No past events found" : filtering ? "No upcoming events found" : "Our first events will be announced soon"}
            description={filtering ? "Try different filters." : "Join the community or subscribe to our newsletter to hear first."}
            action={filtering ? <Link href="/events" className={buttonClasses("outline", "sm")}>Clear filters</Link> : <Link href="/account/register" className={buttonClasses("primary", "sm")}>Join the community</Link>}
          />
        )}
        <Pagination page={list.page} totalPages={list.totalPages} basePath="/events" params={{ when: when === "past" ? "past" : undefined, type, city, q }} />
      </Container>
    </>
  );
}
