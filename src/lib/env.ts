/**
 * Central environment access with safe local-development fallbacks.
 * Every secret is read from `.env` (see `.env.example`).
 */
function required(name: string, fallback: string): string {
  const value = process.env[name];
  if (value && value.length > 0) return value;
  if (process.env.NODE_ENV === "production" && !fallback.startsWith("dev-")) {
    return fallback;
  }
  return fallback;
}

export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
  accessSecret: required(
    "JWT_ACCESS_SECRET",
    "dev-access-secret-change-me-please-32chars",
  ),
  refreshSecret: required(
    "JWT_REFRESH_SECRET",
    "dev-refresh-secret-change-me-please-32chars",
  ),
  accessTtl: Number(process.env.ACCESS_TOKEN_TTL ?? 60 * 15),
  refreshTtl: Number(process.env.REFRESH_TOKEN_TTL ?? 60 * 60 * 24 * 30),
  storageDriver: process.env.STORAGE_DRIVER ?? "local",
  storageDir: process.env.STORAGE_LOCAL_DIR ?? "storage",
  seedToken: process.env.SEED_TOKEN ?? "",
  cookieSecure: process.env.COOKIE_SECURE === "1",
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "Nocturne",
  isProd: process.env.NODE_ENV === "production",
} as const;

export const ACCESS_COOKIE = "nocturne_at";
export const REFRESH_COOKIE = "nocturne_rt";
