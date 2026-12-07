import { getSessionFromRequest } from "@/lib/auth";
import { clientKey, enforceRateLimit, jsonOk, route, searchParams } from "@/lib/http";
import { searchEverything } from "@/lib/services/catalog";
import { searchQuerySchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  enforceRateLimit(clientKey(request, "search"), 240, 60_000);
  const params = searchParams(request);
  const parsed = searchQuerySchema.parse({
    q: params.get("q") ?? "",
    limit: params.get("limit") ?? 12,
  });
  const session = await getSessionFromRequest(request);
  const results = await searchEverything(parsed.q, session?.id ?? null, parsed.limit);
  return jsonOk(results);
});
