import { NextResponse } from "next/server";
import { AuthorizationError, requireAdminAction } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { csvResponse, toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminAction("registrations");
  } catch (e) {
    if (e instanceof AuthorizationError) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    throw e;
  }
  const { id } = await params;
  const db = await createSessionClient();
  const { data } = await db.from("event_registrations").select("*, event:events(title)").eq("event_id", id).order("created_at");
  const csv = toCsv(
    ["Event", "Full Name", "Email", "Phone", "Company", "Designation", "Status", "Registered At"],
    (data ?? []).map((r) => [(r.event as { title: string } | null)?.title, r.full_name, r.email, r.phone, r.company, r.designation, r.status, r.created_at]),
  );
  return csvResponse(`registrations-${id.slice(0, 8)}.csv`, csv);
}
