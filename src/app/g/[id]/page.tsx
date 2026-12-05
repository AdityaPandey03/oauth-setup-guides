import { notFound } from "next/navigation";
import type { Metadata } from "next";
import GuideView from "@/components/GuideView";
import LiveBanner from "@/components/LiveBanner";
import { loadGuide, loadRecording } from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const g = await loadGuide((await params).id);
  return g ? { title: `${g.name} OAuth setup guide (agent-written)`, description: g.verdict.headline } : {};
}

export default async function SharedGuidePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [guide, recording] = await Promise.all([loadGuide(id), loadRecording(id)]);
  if (!guide) notFound();
  return (
    <div className="space-y-6">
      <LiveBanner guide={guide} replayHref={recording ? `/g/${id}/replay` : undefined} />
      <GuideView guide={guide} />
    </div>
  );
}
