import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Sparkles } from "lucide-react";
import GuideView from "@/components/GuideView";
import { getLibraryGuide, library } from "@/lib/library";

export function generateStaticParams() {
  return library.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = getLibraryGuide((await params).slug);
  return g ? { title: `${g.name} OAuth setup guide`, description: g.verdict.headline } : {};
}

export default async function LibraryGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getLibraryGuide((await params).slug);
  if (!guide) notFound();
  const checked = guide.claims.filter((c) => c.status === "verified" || c.status === "tested").length;
  return (
    <div className="space-y-6">
      <div className="glass flex flex-col gap-3 rounded-3xl px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-lg shadow-emerald-500/30">
            <BadgeCheck className="h-4 w-4" aria-hidden />
          </span>
          <span>
            <strong>Library guide.</strong> Drafted by a research agent from official docs; {checked} of {guide.claims.length} claims
            re-checked or tested{guide.meta.lastReviewed ? ` on ${guide.meta.lastReviewed}` : ""}.
            <span className="text-[var(--muted)]">{guide.meta.reviewNote ? ` ${guide.meta.reviewNote}` : ""}</span>
          </span>
        </p>
        <Link
          href={`/generate?q=${encodeURIComponent(guide.name)}`}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[var(--chip)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] no-underline transition hover:bg-[var(--line)] sm:self-auto"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden /> Regenerate live
        </Link>
      </div>
      <GuideView guide={guide} />
    </div>
  );
}
