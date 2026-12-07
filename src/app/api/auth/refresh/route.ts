import { applyCookies, buildAuthCookies, getCookie, revokeRefreshToken, rotateRefreshToken } from "@/lib/auth";
import { REFRESH_COOKIE } from "@/lib/env";
import { clearAuthCookies } from "@/lib/auth";
import { clientKey, enforceRateLimit, errors, jsonOk, route } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (request) => {
  enforceRateLimit(clientKey(request, "refresh"), 60, 60_000);
  const token = getCookie(request, REFRESH_COOKIE);
  if (!token) throw errors.unauthorized("No refresh token present.");

  try {
    const { user } = await rotateRefreshToken(token, request.headers.get("user-agent"));
    const cookies = await buildAuthCookies(user, request);
    return applyCookies(jsonOk({ user }), cookies);
  } catch (error) {
    const response = new Response(
      JSON.stringify({ error: "Your session expired. Please sign in again.", code: "unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json" } },
    );
    return clearAuthCookies(response);
  }
});
