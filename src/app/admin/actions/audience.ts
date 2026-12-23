"use server";

import { redirect } from "next/navigation";
import { adminAction, optStr, str } from "@/lib/admin/helpers";

const APP_STATUSES = ["new", "reviewing", "approved", "declined"];
const MSG_STATUSES = ["new", "read", "archived"];

export async function updateCommunityApplication(id: string, fd: FormData) {
  await adminAction("community", async ({ admin, db }) => {
    const status = str(fd, "status");
    if (!APP_STATUSES.includes(status)) return { status: "error" };
    await db.from("community_applications").update({ status, review_notes: optStr(fd, "notes"), reviewed_by: admin.id, reviewed_at: new Date().toISOString() }).eq("id", id);
    return { status: "success" };
  });
  redirect("/admin/community");
}

export async function updateMessageStatus(id: string, fd: FormData) {
  await adminAction("messages", async ({ db }) => {
    const status = str(fd, "status");
    if (MSG_STATUSES.includes(status)) await db.from("contact_messages").update({ status }).eq("id", id);
    return { status: "success" };
  });
  redirect("/admin/messages");
}

/** One way only: someone who left the newsletter has to subscribe again themselves. */
export async function unsubscribeSubscriber(id: string) {
  await adminAction("newsletter", async ({ db }) => {
    await db.from("newsletter_subscribers").update({ status: "unsubscribed" }).eq("id", id);
    return { status: "success" };
  });
  redirect("/admin/newsletter");
}
