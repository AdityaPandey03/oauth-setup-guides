import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ReplayPlayer from "@/components/ReplayPlayer";
import { loadGuide, loadRecording } from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const g = await loadGuide((await params).id);
  return g ? { title: `Replay: researching ${g.name}` } : {};
}

export default async function SharedReplayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [guide, recording] = await Promise.all([loadGuide(id), loadRecording(id)]);
  if (!guide || !recording) notFound();
  return <ReplayPlayer guide={guide} recording={recording} />;
}
