import { NextResponse } from "next/server";
import { AuthorizationError, requireAdminAction } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { csvResponse, toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdminAction("newsletter");
  } catch (e) {
    if (e instanceof AuthorizationError) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    throw e;
  }
  const db = await createSessionClient();
  const { data } = await db.from("newsletter_subscribers").select("email, status, source, created_at").order("created_at").limit(50000);
  return csvResponse(
    `infounions-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
    toCsv(["Email", "Status", "Source", "Subscribed At"], (data ?? []).map((r) => [r.email, r.status, r.source, r.created_at])),
  );
}
