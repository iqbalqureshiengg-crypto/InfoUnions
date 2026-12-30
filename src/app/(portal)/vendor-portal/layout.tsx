import { AccountNav } from "@/components/account/AccountNav";
import { Container } from "@/components/ui/Layout";
import { signOutAccount } from "@/app/actions/account";
import { BRAND } from "@/lib/constants";
import { requireVendorUser } from "@/lib/member-auth";
import { getVendorPlan } from "@/lib/vendor-plan";
import { createServiceClient } from "@/lib/supabase/service";

export const metadata = { title: { default: "Vendor portal", template: `%s | ${BRAND.name} vendor portal` } };

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const vendor = await requireVendorUser();
  const db = createServiceClient();
  const [{ premium }, { count: enquiries }, { count: meetings }] = await Promise.all([
    getVendorPlan(vendor.vendorId),
    db.from("enquiry_rewards").select("inquiry_id", { count: "exact", head: true }).eq("vendor_id", vendor.vendorId).eq("status", "under_review"),
    db.from("vendor_meetings").select("id", { count: "exact", head: true }).eq("vendor_id", vendor.vendorId).is("resolved_at", null)
      .or(`status.eq.requested,and(status.in.(scheduled,confirmed_by_member,disputed),vendor_completed.is.null,scheduled_at.lte.${new Date().toISOString()})`),
  ]);
  return (
    <Container className="grid grid-cols-[minmax(0,1fr)] gap-8 py-8 sm:py-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <AccountNav
        root="/vendor-portal"
        name={vendor.vendorName}
        detail={`${vendor.fullName} · ${premium ? "Premium" : "Free"} plan`}
        signOut={signOutAccount.bind(null, "vendor")}
        items={[
          { href: "/vendor-portal", label: "Overview", icon: "LayoutDashboard" },
          { href: "/vendor-portal/enquiries", label: "Enquiries", icon: "Inbox", badge: enquiries ?? 0 },
          { href: "/vendor-portal/meetings", label: "Meetings", icon: "Users", badge: meetings ?? 0 },
          { href: "/vendor-portal/premium", label: "Premium", icon: "Award" },
        ]}
      />
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
