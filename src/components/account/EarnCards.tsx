import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, Handshake, HelpCircle, Inbox, Monitor, User, UserPlus } from "lucide-react";
import { EARN_GROUPS, limitText, pointsRange, REWARDS, type RewardActivity } from "@/lib/rewards/config";

const ICONS = { physical: CalendarDays, virtual: Monitor, search: Building2, enquiry: Inbox, meeting: Handshake, quiz: HelpCircle, profile: User, referral: UserPlus };

/** One card per way of earning. Points and limits always come from the database; switched-off activities disappear. */
export function EarnCards({ activities, links = true }: { activities: RewardActivity[]; links?: boolean }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {EARN_GROUPS.map((g) => {
        const range = pointsRange(activities, g.keys);
        if (!range) return null;
        const Icon = ICONS[g.id];
        const limit = g.keys.length === 1 ? limitText(activities.find((a) => a.key === g.keys[0])) : null;
        return (
          <li key={g.id} className="flex flex-col rounded-2xl border border-line bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <Icon className="h-5 w-5 text-brand" aria-hidden />
              <p className="text-right font-display text-lg font-bold leading-tight tabular-nums">{range}<span className="block font-sans text-xs font-medium text-muted">{REWARDS.currency}</span></p>
            </div>
            <h3 className="mt-3 font-bold">{g.title}</h3>
            <p className="mt-1.5 flex-1 text-sm leading-6 text-muted">{g.rule}{limit && ` ${limit}.`}</p>
            {links && <Link href={g.href} className="mt-4 inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand">{g.cta} <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
          </li>
        );
      })}
    </ul>
  );
}
