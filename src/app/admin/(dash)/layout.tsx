import type { Metadata } from "next";
import { AdminNav, type NavGroup } from "@/components/admin/AdminNav";
import { requireAdminPage, canAccess } from "@/lib/auth";
import { isMissingTable } from "@/lib/data/careers";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { signOut } from "../actions/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | InfoUnize Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage("overview");
  const supabase = await createSessionClient();
  const can = (m: Parameters<typeof canAccess>[1]) => canAccess(admin.role, m);

  const [newInquiries, pendingVendors, newApplications, newMessages, openRedemptions, disputedEnquiries, disputedMeetings, accessRequests, companyMoves, schema, newJobApplications, wantPremium, openMeetings] = await Promise.all([
    can("inquiries") ? supabase.from("vendor_inquiries").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    can("marketplace") ? supabase.from("vendor_submissions").select("id", { count: "exact", head: true }).eq("status", "pending") : null,
    can("community") ? supabase.from("community_applications").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    can("messages") ? supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    can("rewards") ? supabase.from("redemption_requests").select("id", { count: "exact", head: true }).in("status", ["requested", "under_review", "approved", "processing"]) : null,
    can("rewards_review") ? supabase.from("enquiry_rewards").select("inquiry_id", { count: "exact", head: true }).eq("status", "disputed") : null,
    can("rewards_review") ? supabase.from("vendor_meetings").select("id", { count: "exact", head: true }).eq("status", "disputed") : null,
    can("rewards") ? supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "pending").not("email_verified_at", "is", null) : null,
    can("rewards") && isServiceRoleConfigured() ? createServiceClient().from("member_change_requests").select("id", { count: "exact", head: true }).eq("status", "review") : null,
    supabase.from("reward_settings").select("company_check_months").maybeSingle(),
    can("careers") ? supabase.from("job_applications").select("id").eq("status", "new").limit(100) : null,
    can("marketplace") ? supabase.from("vendor_plans").select("vendor_id").not("requested_at", "is", null).limit(100) : null,
    can("inquiries") ? supabase.from("vendor_meetings").select("id", { count: "exact", head: true }).eq("status", "requested") : null,
  ]);
  // The new version is live but its database file hasn't been run. 42703 = the column isn't there.
  const missingFiles = [
    schema.error?.code === "42703" && { file: "20261225000001_keep_members_through_job_changes.sql", hidden: "personal email, job changes and access requests" },
    isMissingTable(newJobApplications?.error) && { file: "20261226000001_join_our_team.sql", hidden: "\"Join our team\" and job applications" },
      isMissingTable(wantPremium?.error) && { file: "20261230000001_vendor_plans.sql", hidden: "vendor plans, visitor numbers and the contact details in new vendor requests" },
  ].filter((f) => f !== false);

  const rawGroups: NavGroup[] = [
    { title: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: "LayoutDashboard" as const }] },
    {
      title: "Marketplace & leads",
      items: [
        can("inquiries") && { href: "/admin/inquiries", label: "Vendor Inquiries / Leads", icon: "Inbox", badge: newInquiries?.count ?? 0 },
        can("inquiries") && { href: "/admin/meetings", label: "Vendor Meetings", icon: "Handshake", badge: openMeetings?.count ?? 0 },
        can("marketplace") && { href: "/admin/marketplace/vendors", label: "Vendors", icon: "Store", badge: wantPremium?.data?.length ?? 0 },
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
        can("careers") && { href: "/admin/careers", label: "Join Our Team", icon: "Briefcase", badge: newJobApplications?.data?.length ?? 0 },
        can("newsletter") && { href: "/admin/newsletter", label: "Newsletter", icon: "Mail" },
      ].filter(Boolean) as NavGroup["items"],
    },
    {
      title: "Rewards",
      items: [
        can("rewards") && { href: "/admin/rewards", label: "Overview & Reports", icon: "Award", exact: true },
        can("rewards_review") && { href: "/admin/rewards/review", label: "Reviews & Disputes", icon: "BadgeCheck", badge: [disputedEnquiries, disputedMeetings, accessRequests, companyMoves].reduce((n, r) => n + (r?.count ?? 0), 0) },
        can("rewards_quizzes") && { href: "/admin/rewards/quizzes", label: "Quizzes", icon: "HelpCircle" },
        can("rewards") && { href: "/admin/rewards/redemptions", label: "Redemptions", icon: "Wallet", badge: openRedemptions?.count ?? 0 },
        can("rewards") && { href: "/admin/rewards/gifts", label: "Gifts & Delivery", icon: "Gift" },
        can("rewards") && { href: "/admin/rewards/members", label: "Members", icon: "Users" },
        can("rewards") && { href: "/admin/rewards/sponsors", label: "Sponsors", icon: "Handshake" },
        can("rewards") && { href: "/admin/rewards/settings", label: "Rules & Settings", icon: "SlidersHorizontal" },
        can("rewards") && { href: "/admin/rewards/audit", label: "Activity Log", icon: "History" },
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
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
          {missingFiles.map(({ file, hidden }) => (
            <div key={file} role="alert" className="mb-6 rounded-lg bg-brand px-5 py-4 text-sm text-white">
              <p className="font-bold">One step is left: run the database file.</p>
              <p className="mt-1">Open Supabase → SQL Editor, paste all of <strong>supabase/migrations/{file}</strong> and press Run. Until then, {hidden} stay hidden. The rest of the website works normally.</p>
            </div>
          ))}
          {children}
        </main>
      </div>
    </div>
  );
}
