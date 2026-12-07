import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { refreshTokens, users, type UserRow } from "@/db/schema";
import { ACCESS_COOKIE, REFRESH_COOKIE, env } from "@/lib/env";
import { ApiError, errors } from "@/lib/http";

const accessKey = new TextEncoder().encode(env.accessSecret);
const refreshKey = new TextEncoder().encode(env.refreshSecret);

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  bio: string | null;
  accent: string;
};

export type AccessClaims = SessionUser & { exp: number };

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 11);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function toSessionUser(user: UserRow): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    bio: user.bio,
    accent: user.accent,
  };
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function signAccessToken(user: SessionUser): Promise<string> {
  return new SignJWT({ email: user.email, name: user.name, accent: user.accent })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuedAt()
    .setIssuer("nocturne.fm")
    .setAudience("nocturne-web")
    .setExpirationTime(`${env.accessTtl}s`)
    .sign(accessKey);
}

export async function verifyAccessToken(token: string): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, accessKey, {
      issuer: "nocturne.fm",
      audience: "nocturne-web",
    });
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      email: String(payload.email ?? ""),
      name: String(payload.name ?? ""),
      bio: null,
      accent: String(payload.accent ?? "sage"),
      exp: Number(payload.exp ?? 0),
    };
  } catch {
    return null;
  }
}

/** Issues a rotated refresh token and persists only its SHA-256 hash. */
export async function issueRefreshToken(
  userId: string,
  userAgent?: string | null,
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(48).toString("base64url");
  const expiresAt = new Date(Date.now() + env.refreshTtl * 1000);
  await db.insert(refreshTokens).values({
    userId,
    tokenHash: sha256(token),
    expiresAt,
    userAgent: userAgent ?? null,
  });
  return { token, expiresAt };
}

export async function rotateRefreshToken(token: string, userAgent?: string | null) {
  const tokenHash = sha256(token);
  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash))
    .limit(1);
  if (!row || row.revokedAt || row.expiresAt.getTime() < Date.now()) {
    throw errors.unauthorized("Your session expired. Please sign in again.");
  }
  const [user] = await db.select().from(users).where(eq(users.id, row.userId)).limit(1);
  if (!user) throw errors.unauthorized("Your account is no longer available.");

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.id, row.id));

  const next = await issueRefreshToken(user.id, userAgent);
  return { user: toSessionUser(user), refresh: next };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.tokenHash, sha256(token)));
}

/** Reads + verifies the access cookie from an incoming Request. */
export async function getSessionFromRequest(request: Request): Promise<SessionUser | null> {
  const cookie = request.headers.get("cookie");
  if (!cookie) return null;
  const token = parseCookie(cookie, ACCESS_COOKIE);
  if (!token) return null;
  const claims = await verifyAccessToken(token);
  if (!claims) return null;
  const { exp: _exp, ...user } = claims;
  return user;
}

export async function requireSession(request: Request): Promise<SessionUser> {
  const session = await getSessionFromRequest(request);
  if (!session) throw errors.unauthorized();
  return session;
}

export function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  return parseCookie(header, name);
}

function parseCookie(header: string, name: string): string | null {
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export type AuthCookie = { name: string; value: string; maxAge: number };

export async function buildAuthCookies(user: SessionUser, request?: Request): Promise<AuthCookie[]> {
  const access = await signAccessToken(user);
  const { token: refresh } = await issueRefreshToken(
    user.id,
    request?.headers.get("user-agent") ?? null,
  );
  return [
    { name: ACCESS_COOKIE, value: access, maxAge: env.accessTtl },
    { name: REFRESH_COOKIE, value: refresh, maxAge: env.refreshTtl },
  ];
}

export function applyCookies(response: Response, cookies: AuthCookie[]): Response {
  for (const cookie of cookies) {
    response.headers.append(
      "Set-Cookie",
      [
        `${cookie.name}=${encodeURIComponent(cookie.value)}`,
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        `Max-Age=${cookie.maxAge}`,
        env.cookieSecure ? "Secure" : "",
      ]
        .filter(Boolean)
        .join("; "),
    );
  }
  return response;
}

export function clearAuthCookies(response: Response): Response {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.headers.append(
      "Set-Cookie",
      `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    );
  }
  return response;
}

/** Converts auth failures into the shared JSON envelope. */
export { ApiError };
