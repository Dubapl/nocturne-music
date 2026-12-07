import { clearAuthCookies, getCookie, revokeRefreshToken } from "@/lib/auth";
import { REFRESH_COOKIE } from "@/lib/env";
import { jsonOk, route } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (request) => {
  const token = getCookie(request, REFRESH_COOKIE);
  if (token) await revokeRefreshToken(token);
  return clearAuthCookies(jsonOk({ ok: true }));
});
