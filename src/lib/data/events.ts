import "server-only";
import { readFailed } from "./read-error";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { SAMPLE_EVENTS } from "@/lib/sample-data";
import { sanitizeSearchTerm } from "@/lib/utils";
import type { AgendaItem, EventItem, Paginated, Speaker } from "@/lib/types";

const EVENT_SELECT =
  "id, title, slug, summary, description, event_type, format, starts_at, ends_at, timezone, city, venue, venue_address, virtual_link_note, banner_url, agenda, speakers, contact_email, contact_phone, registration_open, is_featured, is_sample";

type EventRow = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  description: string;
  event_type: string;
  format: string;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  city: string | null;
  venue: string | null;
  venue_address: string | null;
  virtual_link_note: string | null;
  banner_url: string | null;
  agenda: unknown;
  speakers: unknown;
  contact_email: string | null;
  contact_phone: string | null;
  registration_open: boolean;
  is_featured: boolean;
  is_sample: boolean;
};

function mapEvent(r: EventRow): EventItem {
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    summary: r.summary,
    description: r.description,
    eventType: r.event_type,
    format: r.format,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    timezone: r.timezone,
    city: r.city,
    venue: r.venue,
    venueAddress: r.venue_address,
    virtualLinkNote: r.virtual_link_note,
    bannerUrl: r.banner_url,
    agenda: Array.isArray(r.agenda) ? (r.agenda as AgendaItem[]) : [],
    speakers: Array.isArray(r.speakers) ? (r.speakers as Speaker[]) : [],
    contactEmail: r.contact_email,
    contactPhone: r.contact_phone,
    registrationOpen: r.registration_open,
    isFeatured: r.is_featured,
    isSample: r.is_sample,
  };
}

/** An event counts as "upcoming" until it has ended (or its start day has passed). */
function endOf(e: Pick<EventItem, "startsAt" | "endsAt">) {
  return new Date(e.endsAt ?? e.startsAt).getTime();
}

export function isUpcoming(e: Pick<EventItem, "startsAt" | "endsAt">, now = Date.now()) {
  return endOf(e) >= now;
}

export type EventFilters = {
  when?: "upcoming" | "past";
  type?: string;
  city?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};

export async function getEvents(filters: EventFilters = {}): Promise<Paginated<EventItem>> {
  const when = filters.when ?? "upcoming";
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 9;
  const q = sanitizeSearchTerm(filters.q);
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    let items = SAMPLE_EVENTS.filter((e) => (when === "upcoming" ? isUpcoming(e) : !isUpcoming(e)));
    if (filters.type) items = items.filter((e) => e.eventType === filters.type);
    if (filters.city) items = items.filter((e) => (e.city ?? "").toLowerCase() === filters.city!.toLowerCase());
    if (q) {
      const n = q.toLowerCase();
      items = items.filter((e) => `${e.title} ${e.summary} ${e.city} ${e.venue}`.toLowerCase().includes(n));
    }
    items = [...items].sort((a, b) =>
      when === "upcoming" ? a.startsAt.localeCompare(b.startsAt) : b.startsAt.localeCompare(a.startsAt),
    );
    const total = items.length;
    return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
  }

  let query = createPublicClient()
    .from("events")
    .select(EVENT_SELECT, { count: "exact" })
    .order("starts_at", { ascending: when === "upcoming" })
    .range((page - 1) * pageSize, page * pageSize - 1);

  // Upcoming = has not finished yet. Events without an end time use their start time.
  query =
    when === "upcoming"
      ? query.or(`ends_at.gte.${nowIso},and(ends_at.is.null,starts_at.gte.${nowIso})`)
      : query.or(`ends_at.lt.${nowIso},and(ends_at.is.null,starts_at.lt.${nowIso})`);
  if (filters.type) query = query.eq("event_type", filters.type);
  if (filters.city) query = query.ilike("city", sanitizeSearchTerm(filters.city));
  if (q) query = query.or(`title.ilike.%${q}%,summary.ilike.%${q}%,city.ilike.%${q}%,venue.ilike.%${q}%`);

  const { data, count, error } = await query;
  if (error) {
    readFailed("events", error);
    return { items: [], total: 0, page, pageSize, totalPages: 1 };
  }
  const total = count ?? 0;
  return {
    items: ((data ?? []) as EventRow[]).map(mapEvent),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getUpcomingEvents(limit = 3) {
  return (await getEvents({ when: "upcoming", pageSize: limit })).items;
}

export async function getFeaturedEvents(limit = 3): Promise<EventItem[]> {
  const upcoming = (await getEvents({ when: "upcoming", pageSize: 50 })).items;
  return upcoming.filter((e) => e.isFeatured).slice(0, limit);
}

export const getEventBySlug = cache(async (slug: string): Promise<EventItem | null> => {
  if (!isSupabaseConfigured()) return SAMPLE_EVENTS.find((e) => e.slug === slug) ?? null;
  const { data, error } = await createPublicClient().from("events").select(EVENT_SELECT).eq("slug", slug).maybeSingle();
  if (error) {
    readFailed("events", error);
    return null;
  }
  return data ? mapEvent(data as EventRow) : null;
});

export async function getEventCities(): Promise<string[]> {
  const list = !isSupabaseConfigured()
    ? SAMPLE_EVENTS.map((e) => e.city)
    : ((await createPublicClient().from("events").select("city").limit(1000)).data ?? []).map((r) => r.city);
  return Array.from(new Set(list.filter((c): c is string => Boolean(c)))).sort();
}

/** Events that are open for registration, for the "Event selection" dropdown. */
export async function getRegistrableEvents(): Promise<Array<Pick<EventItem, "id" | "title" | "startsAt" | "city" | "isSample">>> {
  const upcoming = (await getEvents({ when: "upcoming", pageSize: 100 })).items;
  return upcoming.filter((e) => e.registrationOpen).map(({ id, title, startsAt, city, isSample }) => ({ id, title, startsAt, city, isSample }));
}

export async function getAllEventSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured()) return SAMPLE_EVENTS.map((e) => e.slug);
  const { data } = await createPublicClient().from("events").select("slug").limit(5000);
  return (data ?? []).map((r) => r.slug);
}
