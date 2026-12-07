import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

/** Typed, consistent API error envelope. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "error",
    public details?: unknown,
  ) {
    super(message);
  }
}

export const errors = {
  unauthorized: (message = "You need to be signed in for that.") =>
    new ApiError(401, message, "unauthorized"),
  forbidden: (message = "You do not have access to that.") =>
    new ApiError(403, message, "forbidden"),
  notFound: (message = "We could not find that.") => new ApiError(404, message, "not_found"),
  badRequest: (message = "That request was not valid.", details?: unknown) =>
    new ApiError(400, message, "bad_request", details),
  tooMany: (message = "Too many requests. Take a breath and try again.") =>
    new ApiError(429, message, "rate_limited"),
  server: (message = "Something went wrong on our side.") =>
    new ApiError(500, message, "server_error"),
};

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, {
    ...init,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...(init?.headers ?? {}),
    },
  });
}

export function jsonError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, code: error.code, details: error.details ?? null },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Please check the highlighted fields.",
        code: "validation_error",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  console.error("[api] unhandled error", error);
  return NextResponse.json(
    { error: "Something went wrong on our side.", code: "server_error" },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

/** Wraps a route handler so every thrown error maps to the JSON envelope. */
export function route<T extends unknown[]>(
  handler: (request: Request, ...rest: T) => Promise<Response>,
) {
  return async (request: Request, ...rest: T): Promise<Response> => {
    try {
      return await handler(request, ...rest);
    } catch (error) {
      return jsonError(error);
    }
  };
}

export async function parseBody<S extends ZodType>(request: Request, schema: S): Promise<Awaited<ReturnType<S["parseAsync"]>>> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw errors.badRequest("Expected a JSON body.");
  }
  return (await schema.parseAsync(payload)) as Awaited<ReturnType<S["parseAsync"]>>;
}

export function searchParams(request: Request): URLSearchParams {
  return new URL(request.url).searchParams;
}

/** ---------------------------------------------------------------------
 * Fixed-window in-memory rate limiter. Good enough for a single Node
 * process; swap for Redis/Upstash in a multi-instance deployment.
 * ------------------------------------------------------------------- */
type Bucket = { count: number; resetAt: number };

const globalForLimiter = globalThis as typeof globalThis & {
  __nocturneRateLimiter?: Map<string, Bucket>;
};

const buckets = globalForLimiter.__nocturneRateLimiter ?? new Map<string, Bucket>();
globalForLimiter.__nocturneRateLimiter = buckets;

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; remaining: number; retryAfter: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, remaining: 0, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, remaining: limit - bucket.count, retryAfter: 0 };
}

export function enforceRateLimit(key: string, limit: number, windowMs: number): void {
  const result = rateLimit(key, limit, windowMs);
  if (!result.ok) throw errors.tooMany();
}

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": process.env.CORS_ORIGIN ?? "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Range",
  "Access-Control-Expose-Headers": "Content-Range, Accept-Ranges, Content-Length",
} as const;
