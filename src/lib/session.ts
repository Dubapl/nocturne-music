import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/env";
import { verifyAccessToken, type SessionUser } from "@/lib/auth";

/**
 * Server-component session reader. Returns null for guests so public pages
 * (home, search, album, artist) render without forcing a sign-in.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  const claims = await verifyAccessToken(token);
  if (!claims) return null;
  const { exp: _exp, ...user } = claims;
  return user;
}
