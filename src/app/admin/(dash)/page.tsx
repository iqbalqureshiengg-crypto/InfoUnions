import Link from "next/link";
import { AdminHeader, ConfigWarning, Panel, StatusPill } from "@/components/admin/AdminUI";
import { canAccess, requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { adminRecipients, isEmailConfigured } from "@/lib/email/send";
import { isServiceRoleConfigured } from "@/lib/supabase/service";
import { inquiryStatusLabel } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireAdminPage("overview");
  const { denied } = await searchParams;
  const db = await createSessionClient();
  const can = (m: Parameters<typeof canAccess>[1]) => canAccess(admin.role, m);
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const nowIso = new Date().toISOString();

  type Tile = { label: string; value: number; href: string; highlight?: boolean };
  const tiles: Tile[] = [];
  if (can("articles")) {
    tiles.push({ label: "Total Articles", value: await count(db.from("articles").select("id", { count: "exact", head: true })), href: "/admin/articles" });
    tiles.push({ label: "Published Articles", value: await count(db.from("articles").select("id", { count: "exact", head: true }).eq("status", "published")), href: "/admin/articles?status=published" });
  }
  if (can("events")) {
    tiles.push({ label: "Upcoming Events", value: await count(db.from("events").select("id", { count: "exact", head: true }).gte("starts_at", nowIso)), href: "/admin/events" });
  }
  if (can("registrations")) {
    tiles.push({ label: "Total Registrations", value: await count(db.from("event_registrations").select("id", { count: "exact", head: true })), href: "/admin/events" });
  }
  if (can("marketplace")) {
    tiles.push({ label: "Total Vendors", value: await count(db.from("vendors").select("id", { count: "exact", head: true }).eq("status", "approved")), href: "/admin/marketplace/vendors" });
    tiles.push({ label: "Pending Vendor Approvals", value: await count(db.from("vendor_submissions").select("id", { count: "exact", head: true }).eq("status", "pending")), href: "/admin/marketplace/submissions", highlight: true });
  }
  if (can("inquiries")) {
    tiles.push({ label: "New Inquiries", value: await count(db.from("vendor_inquiries").select("id", { count: "exact", head: true }).eq("status", "new")), href: "/admin/inquiries?status=new", highlight: true });
  }
  if (can("newsletter")) {
    tiles.push({ label: "Newsletter Subscribers", value: await count(db.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "subscribed")), href: "/admin/newsletter" });
  }

  const recent = can("inquiries")
    ? (await db.from("vendor_inquiries").select("id, reference, buyer_name, buyer_company, vendor_name_snapshot, status, created_at").order("created_at", { ascending: false }).limit(6)).data ?? []
    : [];

  const emailOk = isEmailConfigured();
  const adminEmailOk = adminRecipients().length > 0;

  return (
    <>
      <AdminHeader title={`Welcome${admin.fullName ? `, ${admin.fullName.split(" ")[0]}` : ""}`} description="Here's what's happening across InfoUnions." />
      {denied && <ConfigWarning>Your role doesn&apos;t have access to that section. Ask an administrator if you need it.</ConfigWarning>}
      {(!emailOk || !adminEmailOk || !isServiceRoleConfigured()) && (
        <ConfigWarning>
          <strong>Setup incomplete:</strong>{" "}
          {!isServiceRoleConfigured() && "SUPABASE_SECRET_KEY is missing, so public forms can't save. "}
          {!emailOk && "Email (Resend) is not configured, so no emails are being sent and inquiries can't be forwarded to vendors. "}
          {emailOk && !adminEmailOk && "ADMIN_NOTIFICATION_EMAIL is empty, so admin alerts aren't being sent. "}
          See docs/SETUP.md.
        </ConfigWarning>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className={`rounded-xl border p-5 transition hover:shadow-card ${t.highlight && t.value > 0 ? "border-brand bg-white" : "border-line bg-white"}`}>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">{t.label}</p>
            <p className={`mt-2 font-display text-3xl font-bold ${t.highlight && t.value > 0 ? "text-brand" : ""}`}>{t.value.toLocaleString("en-IN")}</p>
          </Link>
        ))}
      </div>

      {can("inquiries") && (
        <Panel title="Latest inquiries" className="mt-8" actions={<Link href="/admin/inquiries" className="text-xs font-semibold text-brand">View all</Link>}>
          {recent.length ? (
            <ul className="divide-y divide-line">
              {recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/inquiries/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-brand">
                    <div>
                      <p className="text-sm font-semibold">{r.reference} · {r.buyer_name} <span className="font-normal text-muted">({r.buyer_company})</span></p>
                      <p className="text-xs text-muted">For {r.vendor_name_snapshot} · {formatDateTime(r.created_at)}</p>
                    </div>
                    <StatusPill status={r.status} label={inquiryStatusLabel(r.status)} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No inquiries yet.</p>
          )}
        </Panel>
      )}
    </>
  );
}
