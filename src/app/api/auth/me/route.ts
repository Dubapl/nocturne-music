import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionFromRequest, requireSession, toSessionUser } from "@/lib/auth";
import { errors, jsonOk, parseBody, route } from "@/lib/http";
import { profileSchema } from "@/lib/validation";
import type { UserDTO } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toUserDTO(row: typeof users.$inferSelect): UserDTO {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    bio: row.bio,
    accent: row.accent,
    createdAt: row.createdAt.toISOString(),
  };
}

export const GET = route(async (request) => {
  const session = await getSessionFromRequest(request);
  if (!session) return jsonOk({ user: null });
  const [row] = await db.select().from(users).where(eq(users.id, session.id)).limit(1);
  if (!row) return jsonOk({ user: null });
  return jsonOk({ user: toUserDTO(row) });
});

export const PATCH = route(async (request) => {
  const session = await requireSession(request);
  const input = await parseBody(request, profileSchema);
  if (Object.keys(input).length === 0) throw errors.badRequest("Nothing to update.");

  const [row] = await db
    .update(users)
    .set({
      ...(input.name ? { name: input.name } : {}),
      ...(input.bio !== undefined ? { bio: input.bio } : {}),
      ...(input.accent ? { accent: input.accent } : {}),
    })
    .where(eq(users.id, session.id))
    .returning();

  if (!row) throw errors.notFound("Account not found.");
  return jsonOk({ user: toUserDTO(row), session: toSessionUser(row) });
});
