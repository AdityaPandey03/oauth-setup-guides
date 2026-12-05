import type { Metadata } from "next";
import { redirect } from "next/navigation";
import GeneratePanel from "@/components/GeneratePanel";
import { engineMode } from "@/lib/agent/engine";
import { recordedRuns } from "@/lib/recorded";

export const metadata: Metadata = { title: "Researching… · OAuth Setup Guides" };

export default async function GeneratePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 120);
  if (q.length < 2) redirect("/");
  const recorded = recordedRuns.map((r) => ({ slug: r.slug, name: r.guide.name, seconds: r.guide.meta.usage?.seconds ?? null }));
  return <GeneratePanel query={q} mode={engineMode()} recorded={recorded} />;
}
