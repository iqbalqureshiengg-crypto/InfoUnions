import { NextResponse } from "next/server";
import { AuthorizationError, requireAdminAction } from "@/lib/auth";
import { isUuid } from "@/lib/admin/helpers";
import { createSessionClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Downloads an applicant's CV. The file is always saved, never opened inside the website. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminAction("careers");
  } catch (e) {
    if (e instanceof AuthorizationError) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    throw e;
  }
  const { id } = await params;
  const db = await createSessionClient();
  const { data } = isUuid(id) ? await db.from("job_applications").select("full_name, cv_path").eq("id", id).maybeSingle() : { data: null };
  const file = data?.cv_path ? (await db.storage.from("applications").download(data.cv_path)).data : null;
  if (!data?.cv_path || !file) return NextResponse.json({ error: "CV not found" }, { status: 404 });
  return new Response(file, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="cv-${slugify(data.full_name) || "applicant"}.${data.cv_path.split(".").pop()}"`,
      "Cache-Control": "no-store",
    },
  });
}
