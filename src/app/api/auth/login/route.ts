import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { applyCookies, buildAuthCookies, toSessionUser, verifyPassword } from "@/lib/auth";
import { clientKey, enforceRateLimit, errors, jsonOk, parseBody, route } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (request) => {
  enforceRateLimit(clientKey(request, "login"), 12, 10 * 60_000);
  const input = await parseBody(request, loginSchema);
  await ensureSeeded();

  const [user] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw errors.unauthorized("Email or password is incorrect.");
  }

  const sessionUser = toSessionUser(user);
  const cookies = await buildAuthCookies(sessionUser, request);
  return applyCookies(jsonOk({ user: sessionUser }), cookies);
});
