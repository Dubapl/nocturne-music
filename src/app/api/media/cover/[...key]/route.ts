import { errors, jsonError } from "@/lib/http";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ key: string[] }> };

/** Serves uploaded cover art through the storage adapter. */
export async function GET(_request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { key } = await ctx.params;
    const objectKey = `covers/${key.join("/")}`;
    const stat = await storage.stat(objectKey);
    if (!stat) throw errors.notFound("Cover not found.");
    const bytes = await storage.read(objectKey);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": stat.contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=604800, immutable",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
