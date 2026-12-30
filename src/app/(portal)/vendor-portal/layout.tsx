import { AccountNav } from "@/components/account/AccountNav";
import { Container } from "@/components/ui/Layout";
import { signOutAccount } from "@/app/actions/account";
import { BRAND } from "@/lib/constants";
import { requireVendorUser } from "@/lib/member-auth";
import { getVendorPlan } from "@/lib/vendor-plan";
import { getPortalBadges } from "@/lib/vendor-portal-data";

export const metadata = { title: { default: "Vendor portal", template: `%s | ${BRAND.name} vendor portal` } };

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const vendor = await requireVendorUser();
  const [{ premium }, { enquiries, meetings }] = await Promise.all([getVendorPlan(vendor.vendorId), getPortalBadges(vendor)]);
  return (
    <Container className="grid grid-cols-[minmax(0,1fr)] gap-8 py-8 sm:py-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <AccountNav
        root="/vendor-portal"
        name={vendor.vendorName}
        detail={`${vendor.fullName} · ${premium ? "Premium" : "Free"} plan`}
        signOut={signOutAccount.bind(null, "vendor")}
        items={[
          { href: "/vendor-portal", label: "Overview", icon: "LayoutDashboard" },
          { href: "/vendor-portal/enquiries", label: "Enquiries", icon: "Inbox", badge: enquiries },
          { href: "/vendor-portal/meetings", label: "Meetings", icon: "Users", badge: meetings },
          { href: "/vendor-portal/premium", label: "Premium", icon: "Award" },
        ]}
      />
      <div className="min-w-0">
        {vendor.isDemo && <p className="mb-6 rounded-lg bg-ink px-4 py-2.5 text-sm text-white"><strong>Demo.</strong> The people, companies and numbers here are made up.</p>}
        {children}
      </div>
    </Container>
  );
}
