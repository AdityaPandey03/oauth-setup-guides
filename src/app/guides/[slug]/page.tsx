import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--card)] px-4 py-3 text-sm ring-1 ring-[var(--line)]">
        <p>
          <strong>Library guide.</strong> Drafted by a research agent from official docs; {checked} of {guide.claims.length} claims
          re-checked or tested{guide.meta.lastReviewed ? ` on ${guide.meta.lastReviewed}` : ""}.
          {guide.meta.reviewNote ? ` ${guide.meta.reviewNote}` : ""}
        </p>
        <Link href={`/generate?q=${encodeURIComponent(guide.name)}`} className="text-sm">
          Regenerate live
        </Link>
      </div>
      <GuideView guide={guide} />
    </div>
  );
}
