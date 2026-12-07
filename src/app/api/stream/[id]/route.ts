import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tracks } from "@/db/schema";
import { ensureAudioFile } from "@/lib/audio-files";
import { errors, jsonError } from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Ctx = { params: Promise<{ id: string }> };

/**
 * HTTP Range streaming endpoint.
 * - `Range: bytes=0-` -> 206 Partial Content with Content-Range
 * - no Range          -> 200 with full body + Accept-Ranges
 * - unsatisfiable     -> 416 with Content-Range: bytes * /size
 */
export async function GET(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { id } = await ctx.params;
    if (!UUID_RE.test(id)) throw errors.notFound("Track not found.");
    await ensureSeeded();

    const [track] = await db
      .select({
        id: tracks.id,
        audioKey: tracks.audioKey,
        audioMime: tracks.audioMime,
        toneSeed: tracks.toneSeed,
        durationSec: tracks.durationSec,
      })
      .from(tracks)
      .where(eq(tracks.id, id))
      .limit(1);

    if (!track) throw errors.notFound("Track not found.");

    await ensureAudioFile(track);
    const stat = await storage.stat(track.audioKey);
    if (!stat) throw errors.server("Audio is unavailable for this track.");

    const size = stat.size;
    const headers = new Headers({
      "Accept-Ranges": "bytes",
      "Content-Type": track.audioMime || stat.contentType,
      "Cache-Control": "public, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Expose-Headers": "Content-Range, Accept-Ranges, Content-Length",
    });

    const rangeHeader = request.headers.get("range");
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" },
        });
      }
      let start = match[1] ? Number(match[1]) : 0;
      let end = match[2] ? Number(match[2]) : size - 1;
      if (!match[1] && match[2]) {
        const suffix = Number(match[2]);
        start = Math.max(0, size - suffix);
        end = size - 1;
      }
      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        start > end ||
        start >= size ||
        end < 0
      ) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" },
        });
      }
      end = Math.min(end, size - 1);
      const stream = await storage.stream(track.audioKey, start, end);
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(Readable.toWeb(stream) as unknown as ReadableStream, {
        status: 206,
        headers,
      });
    }

    const stream = await storage.stream(track.audioKey);
    headers.set("Content-Length", String(size));
    return new Response(Readable.toWeb(stream) as unknown as ReadableStream, {
      status: 200,
      headers,
    });
  } catch (error) {
    return jsonError(error);
  }
}

/** HEAD advertises range capability without transferring audio bytes. */
export async function HEAD(_request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { id } = await ctx.params;
    await ensureSeeded();
    const [track] = await db
      .select({
        audioKey: tracks.audioKey,
        audioMime: tracks.audioMime,
        toneSeed: tracks.toneSeed,
        durationSec: tracks.durationSec,
      })
      .from(tracks)
      .where(eq(tracks.id, id))
      .limit(1);
    if (!track) return new Response(null, { status: 404 });
    await ensureAudioFile(track);
    const stat = await storage.stat(track.audioKey);
    if (!stat) return new Response(null, { status: 404 });
    return new Response(null, {
      status: 200,
      headers: {
        "Accept-Ranges": "bytes",
        "Content-Type": track.audioMime,
        "Content-Length": String(stat.size),
      },
    });
  } catch {
    return new Response(null, { status: 500 });
  }
}
