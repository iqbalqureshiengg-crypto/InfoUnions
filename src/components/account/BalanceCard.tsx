import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PointsCoin, PointsSurface, PointsWordmark } from "@/components/rewards/InfoPoints";
import { buttonClasses } from "@/components/ui/Button";
import { points } from "@/lib/rewards/config";

/** The member's balance and how far it is from the redemption goal. */
export function BalanceCard({ available, goal, redemptionsOpen, name, as: Heading = "h2" }: { available: number; goal: number; redemptionsOpen: boolean; name: string; as?: "h1" | "h2" }) {
  const progress = goal ? Math.max(0, Math.min(100, Math.floor((available / goal) * 100))) : 0;
  const eligible = goal > 0 && available >= goal;
  return (
    <section aria-labelledby="balance">
      <PointsSurface className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <PointsWordmark dark className="text-xl sm:text-2xl" />
            <p className="mt-1 text-sm text-white/65">{name}</p>
          </div>
          <PointsCoin className="h-16 w-16 sm:h-24 sm:w-24" />
        </div>
        <Heading id="balance" className="mt-6 font-sans text-sm font-medium tracking-normal text-white/75">Your balance</Heading>
        <p className="mt-1 font-display text-6xl font-bold leading-none tracking-tight tabular-nums sm:text-7xl">{points(available)}</p>
        {goal > 0 && (
          <div className="mt-8">
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="text-white/75">Redemption goal: {points(goal)}</span>
              <span className="font-display text-lg font-bold tabular-nums">{progress}%</span>
            </div>
            <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to redemption" className="relative mt-3 h-3 rounded-full bg-white/15">
              <div className="points-fill h-full rounded-full bg-linear-to-r from-brand-dark to-brand" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-white/75">
                {eligible ? (redemptionsOpen ? "You've reached the goal and can redeem your points." : "You've reached the goal. Redemptions will open soon.") : `${points(goal - available)} more to become eligible.`}
              </p>
              {eligible && redemptionsOpen && <Link href="/account/redeem" className={buttonClasses("primary", "md")}>Redeem points <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
            </div>
          </div>
        )}
      </PointsSurface>
    </section>
  );
}
