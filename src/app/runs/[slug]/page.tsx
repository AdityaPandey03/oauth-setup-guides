import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ReplayPlayer from "@/components/ReplayPlayer";
import { getRecordedRun, recordedRuns } from "@/lib/recorded";

export const dynamicParams = false;
export const generateStaticParams = () => recordedRuns.map((r) => ({ slug: r.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = getRecordedRun((await params).slug);
  return r ? { title: `Replay: researching ${r.guide.name}`, description: r.guide.verdict.headline } : {};
}

export default async function RecordedRunPage({ params }: { params: Promise<{ slug: string }> }) {
  const r = getRecordedRun((await params).slug);
  if (!r) notFound();
  return <ReplayPlayer guide={r.guide} recording={r.recording} />;
}
