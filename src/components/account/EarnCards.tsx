import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, Handshake, HelpCircle, Inbox, Monitor, User, UserPlus } from "lucide-react";
import { PointsAmount } from "@/components/rewards/InfoPoints";
import { EARN_GROUPS, limitText, pointsRange, type RewardActivity } from "@/lib/rewards/config";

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
          <li key={g.id} className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-card-hover sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <PointsAmount className="whitespace-nowrap text-xl" coin="h-8 w-8">{range}</PointsAmount>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper text-ink transition group-hover:bg-brand group-hover:text-white"><Icon className="h-5 w-5" aria-hidden /></span>
            </div>
            <h3 className="mt-5 text-lg font-bold">{g.title}</h3>
            <p className="mt-1.5 flex-1 text-sm leading-6 text-muted">{g.rule}{limit && ` ${limit}.`}</p>
            {links && <Link href={g.href} className="mt-4 inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand">{g.cta} <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
          </li>
        );
      })}
    </ul>
  );
}
