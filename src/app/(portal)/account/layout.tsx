import { AccountNav } from "@/components/account/AccountNav";
import { Container } from "@/components/ui/Layout";
import { Notice } from "@/components/ui/EmptyState";
import { signOutAccount } from "@/app/actions/account";
import { isWaiting, requireMember } from "@/lib/member-auth";
import { REWARDS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";

export const metadata = { title: { default: "My account", template: `%s | ${REWARDS.programme}` } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const member = await requireMember(true);
  const waiting = isWaiting(member);
  const config = await getRewardsConfig();
  return (
    <Container className="grid grid-cols-[minmax(0,1fr)] gap-8 py-8 sm:py-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <AccountNav
        root="/account"
        name={member.full_name}
        detail={member.company ?? member.email}
        signOut={signOutAccount.bind(null, "member")}
        items={waiting ? [
          { href: "/account/review", label: "Your request", icon: "User" },
          { href: "/account/privacy", label: "Privacy", icon: "ShieldCheck" },
        ] : [
          { href: "/account", label: "Overview", icon: "LayoutDashboard" },
          { href: "/account/wallet", label: "Wallet", icon: "Wallet" },
          { href: "/account/events", label: "My events", icon: "CalendarDays" },
          { href: "/account/enquiries", label: "Vendor enquiries", icon: "Inbox" },
          { href: "/account/meetings", label: "Vendor meetings", icon: "Users" },
          { href: "/account/quizzes", label: "Quizzes", icon: "HelpCircle" },
          { href: "/account/referrals", label: "Referrals", icon: "UserPlus" },
          { href: "/account/achievements", label: "Achievements", icon: "Award" },
          ...(config?.settings.leaderboard_enabled ? [{ href: "/account/leaderboard", label: "Leaderboard", icon: "Trophy" as const }] : []),
          { href: "/account/redeem", label: "Redeem", icon: "Gift" },
          { href: "/account/profile", label: "Profile", icon: "User" },
          ...(member.company_confirmed_at ? [{ href: "/account/company", label: "Company & email", icon: "Building2" as const }] : []),
          { href: "/account/privacy", label: "Privacy", icon: "ShieldCheck" },
        ]}
      />
      <div className="min-w-0">
        {member.status === "suspended" && <div className="mb-6"><Notice tone="warning">Your account is suspended, so you can&apos;t earn or redeem points. Please <a href="/contact" className="font-semibold text-brand">contact us</a> if you think this is a mistake.</Notice></div>}
        {!waiting && !config?.settings.programme_enabled && <div className="mb-6"><Notice>{REWARDS.programme} hasn&apos;t launched yet. You can complete your profile now; earning starts at launch.</Notice></div>}
        {children}
      </div>
    </Container>
  );
}
