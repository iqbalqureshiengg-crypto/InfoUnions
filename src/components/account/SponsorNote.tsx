import Image from "next/image";

/** Always shown on sponsored quizzes, before the questions. */
export function SponsorNote({ sponsor }: { sponsor: { name: string; logo_url: string | null; website: string | null } }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-line bg-white p-4">
      {sponsor.logo_url && <div className="relative h-12 w-24 shrink-0"><Image src={sponsor.logo_url} alt={`${sponsor.name} logo`} fill sizes="96px" className="object-contain" /></div>}
      <p className="text-sm"><strong>Sponsored</strong> by {sponsor.website ? <a href={sponsor.website} target="_blank" rel="noopener noreferrer sponsored" className="font-semibold text-brand">{sponsor.name}</a> : sponsor.name}<span className="block text-xs text-muted">Sponsors don&apos;t influence marketplace results, rankings or recommendations.</span></p>
    </div>
  );
}
