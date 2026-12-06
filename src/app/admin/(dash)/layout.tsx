import type { Metadata } from "next";
import { AdminNav, type NavGroup } from "@/components/admin/AdminNav";
import { requireAdminPage, canAccess } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { signOut } from "../actions/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | InfoUnions Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage("overview");
  const supabase = await createSessionClient();
  const can = (m: Parameters<typeof canAccess>[1]) => canAccess(admin.role, m);

  const [newInquiries, pendingVendors, newApplications, newMessages] = await Promise.all([
    can("inquiries") ? supabase.from("vendor_inquiries").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    can("marketplace") ? supabase.from("vendor_submissions").select("id", { count: "exact", head: true }).eq("status", "pending") : null,
    can("community") ? supabase.from("community_applications").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    can("messages") ? supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new") : null,
  ]);

  const rawGroups: NavGroup[] = [
    { title: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: "LayoutDashboard" as const }] },
    {
      title: "Marketplace & leads",
      items: [
        can("inquiries") && { href: "/admin/inquiries", label: "Vendor Inquiries / Leads", icon: "Inbox", badge: newInquiries?.count ?? 0 },
        can("marketplace") && { href: "/admin/marketplace/vendors", label: "Vendors", icon: "Store" },
        can("marketplace") && { href: "/admin/marketplace/submissions", label: "Vendor Applications", icon: "ClipboardList", badge: pendingVendors?.count ?? 0 },
        can("marketplace") && { href: "/admin/marketplace/categories", label: "Categories", icon: "Tags" },
      ].filter(Boolean) as NavGroup["items"],
    },
    {
      title: "Content",
      items: [
        can("articles") && { href: "/admin/articles", label: "News & Articles", icon: "FileText" },
        can("events") && { href: "/admin/events", label: "Events & Registrations", icon: "CalendarDays" },
      ].filter(Boolean) as NavGroup["items"],
    },
    {
      title: "Audience",
      items: [
        can("community") && { href: "/admin/community", label: "Community Applications", icon: "Users", badge: newApplications?.count ?? 0 },
        can("messages") && { href: "/admin/messages", label: "Messages", icon: "MessageSquare", badge: newMessages?.count ?? 0 },
        can("newsletter") && { href: "/admin/newsletter", label: "Newsletter", icon: "Mail" },
      ].filter(Boolean) as NavGroup["items"],
    },
    {
      title: "Administration",
      items: [
        can("settings") && { href: "/admin/settings", label: "Website Settings", icon: "Settings" },
        can("team") && { href: "/admin/team", label: "Team & Roles", icon: "UserCog" },
      ].filter(Boolean) as NavGroup["items"],
    },
  ];
  const groups = rawGroups.filter((g) => g.items.length > 0);

  return (
    <div className="min-h-dvh bg-paper">
      <AdminNav groups={groups} user={{ name: admin.fullName || admin.email, role: admin.role }} signOutAction={signOut} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
