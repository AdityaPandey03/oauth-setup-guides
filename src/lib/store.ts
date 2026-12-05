import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Guide } from "./guide-schema";
import type { RunRecording } from "./agent/events";

// Generated guides are saved so their link can be shared, together with a recording of the run
// so the link can also replay how the guide was researched.
// On Vercel: Vercel Blob (set BLOB_READ_WRITE_TOKEN). Locally: JSON files in .data/.
// Blob objects are public-read but unlisted: the id is random and unguessable.

const LOCAL_DIR = path.join(process.cwd(), ".data");
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export function newGuideId(slug: string): string {
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  const clean = slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "app";
  return `${clean}-${rand}`;
}

const validId = (id: string) => /^[a-z0-9-]{3,60}$/.test(id);

async function put(kind: "guides" | "runs", id: string, data: unknown): Promise<void> {
  const body = JSON.stringify(data);
  if (useBlob()) {
    const { put } = await import("@vercel/blob");
    await put(`${kind}/${id}.json`, body, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return;
  }
  await mkdir(path.join(LOCAL_DIR, kind), { recursive: true });
  await writeFile(path.join(LOCAL_DIR, kind, `${id}.json`), body);
}

async function get<T>(kind: "guides" | "runs", id: string): Promise<T | null> {
  if (!validId(id)) return null;
  if (useBlob()) {
    const { head } = await import("@vercel/blob");
    try {
      const meta = await head(`${kind}/${id}.json`);
      const res = await fetch(meta.url, { cache: "force-cache" });
      return res.ok ? ((await res.json()) as T) : null;
    } catch {
      return null;
    }
  }
  try {
    return JSON.parse(await readFile(path.join(LOCAL_DIR, kind, `${id}.json`), "utf8")) as T;
  } catch {
    return null;
  }
}

export async function saveRun(id: string, guide: Guide, recording: RunRecording): Promise<void> {
  if (!validId(id)) throw new Error("bad id");
  await put("guides", id, guide);
  await put("runs", id, recording).catch((err) => console.error("could not save run recording", err));
}

export const loadGuide = (id: string) => get<Guide>("guides", id);
export const loadRecording = (id: string) => get<RunRecording>("runs", id);
