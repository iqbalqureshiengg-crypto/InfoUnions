import { NextResponse } from "next/server";
import { getCurrentMember } from "@/lib/member-auth";

export const dynamic = "force-dynamic";

/** The signed-in member's own contact details, used to fill in forms for them. */
export async function GET() {
  const m = await getCurrentMember();
  return NextResponse.json(
    m ? { fullName: m.full_name, email: m.email, phone: m.phone, company: m.company, designation: m.designation } : null,
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
