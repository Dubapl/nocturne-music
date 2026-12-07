import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { applyCookies, buildAuthCookies, hashPassword, toSessionUser } from "@/lib/auth";
import { ApiError, clientKey, enforceRateLimit, jsonOk, parseBody, route } from "@/lib/http";
import { registerSchema } from "@/lib/validation";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (request) => {
  enforceRateLimit(clientKey(request, "register"), 8, 10 * 60_000);
  const input = await parseBody(request, registerSchema);
  await ensureSeeded();

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);
  if (existing.length > 0) {
    throw new ApiError(409, "An account with that email already exists.", "email_taken");
  }

  const [user] = await db
    .insert(users)
    .values({
      email: input.email,
      name: input.name,
      passwordHash: await hashPassword(input.password),
      accent: ["sage", "amber", "indigo", "rose"][Math.floor(Math.random() * 4)],
    })
    .returning();

  const sessionUser = toSessionUser(user);
  const cookies = await buildAuthCookies(sessionUser, request);
  return applyCookies(jsonOk({ user: sessionUser }, { status: 201 }), cookies);
});
