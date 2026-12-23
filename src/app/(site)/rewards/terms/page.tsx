import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/layout/LegalPage";
import { REWARDS } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { draftTerms } from "@/lib/rewards/terms";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const on = (await getRewardsConfig())?.settings.programme_enabled;
  return { title: `${REWARDS.programme} Terms`, alternates: { canonical: "/rewards/terms" }, robots: on ? undefined : { index: false } };
}

export default async function RewardsTerms() {
  const config = await getRewardsConfig();
  if (!config) notFound();
  const own = config.settings.terms_markdown?.trim();
  return <LegalPage title={`${REWARDS.programme} Terms`} body={own || draftTerms(config)} draft={!own} />;
}
