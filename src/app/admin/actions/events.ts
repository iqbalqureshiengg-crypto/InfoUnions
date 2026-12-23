"use server";

import { redirect } from "next/navigation";
import { adminAction, bool, dbError, istToIso, optStr, parseLines, revalidatePublic, str, uploadImage } from "@/lib/admin/helpers";
import { EVENT_FORMATS, EVENT_TYPES } from "@/lib/constants";
import { callRewards, isProgrammeOn } from "@/lib/rewards/server";
import { slugify } from "@/lib/utils";
import type { FormState } from "@/lib/types";

export async function saveEvent(eventId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("events", async ({ db }) => {
    const title = str(fd, "title");
    const errors: Record<string, string> = {};
    if (title.length < 5) errors.title = "Title must be at least 5 characters.";
    const eventType = str(fd, "eventType");
    if (!EVENT_TYPES.some((t) => t.value === eventType)) errors.eventType = "Choose an event category.";
    const format = str(fd, "format");
    if (!EVENT_FORMATS.some((f) => f.value === format)) errors.format = "Choose a format.";
    const startsAt = istToIso(str(fd, "startsAt"));
    if (!startsAt) errors.startsAt = "Enter the start date and time.";
    const endsAt = str(fd, "endsAt") ? istToIso(str(fd, "endsAt")) : null;
    if (endsAt && startsAt && endsAt < startsAt) errors.endsAt = "End must be after the start.";
    const slug = slugify(str(fd, "slug") || title);
    if (Object.keys(errors).length) return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: errors };

    let banner: string | null | undefined;
    try {
      banner = await uploadImage(db, fd.get("banner"), "events");
    } catch (e) {
      return { status: "error", fieldErrors: { banner: (e as Error).message } };
    }
    if (bool(fd, "removeBanner")) banner = null;

    const agenda = parseLines(str(fd, "agenda")).map(([time, title, description]) => ({ time, title: title ?? "", ...(description ? { description } : {}) }));
    const speakers = parseLines(str(fd, "speakers")).map(([name, designation, company]) => ({ name, ...(designation ? { designation } : {}), ...(company ? { company } : {}) }));
    const capacity = Number.parseInt(str(fd, "capacity"), 10);

    const row = {
      title,
      slug,
      summary: optStr(fd, "summary"),
      description: str(fd, "description"),
      event_type: eventType,
      format,
      starts_at: startsAt!,
      ends_at: endsAt,
      city: optStr(fd, "city"),
      venue: optStr(fd, "venue"),
      venue_address: optStr(fd, "venueAddress"),
      virtual_link_note: optStr(fd, "virtualLinkNote"),
      agenda,
      speakers,
      contact_email: optStr(fd, "contactEmail"),
      contact_phone: optStr(fd, "contactPhone"),
      registration_open: bool(fd, "registrationOpen"),
      capacity: Number.isFinite(capacity) && capacity > 0 ? capacity : null,
      is_featured: bool(fd, "isFeatured"),
      status: str(fd, "status") === "published" ? "published" : "draft",
      ...(banner !== undefined ? { banner_url: banner } : {}),
    };
    const res = eventId
      ? await db.from("events").update(row).eq("id", eventId).select("id").single()
      : await db.from("events").insert(row).select("id").single();
    if (res.error) return dbError(res.error.message);
    revalidatePublic();
    if (!eventId) redirect(`/admin/events/${res.data.id}?saved=1`);
    return { status: "success", message: "Event saved." };
  });
}

export async function deleteEvent(eventId: string) {
  await adminAction("events", async ({ db }) => {
    await db.from("events").delete().eq("id", eventId);
    revalidatePublic();
    return { status: "success" };
  });
  redirect("/admin/events?deleted=1");
}

const REG_STATUSES = ["registered", "confirmed", "waitlisted", "cancelled", "attended"];

export async function updateRegistrationStatus(eventId: string, registrationId: string, fd: FormData) {
  await adminAction("registrations", async ({ db, admin }) => {
    const status = str(fd, "status");
    if (REG_STATUSES.includes(status)) await db.from("event_registrations").update({ status }).eq("id", registrationId);
    // Marking someone as attended also verifies them for rewards, where the event takes part.
    if (status === "attended" && (await isProgrammeOn())) await callRewards("rewards_record_attendance", { p_registration: registrationId, p_method: "admin", p_mode: null, p_minutes: null, p_actor: admin.id });
    return { status: "success" };
  });
  redirect(`/admin/events/${eventId}/registrations`);
}
