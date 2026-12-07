import { createReadStream, type ReadStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

export type StorageStat = { size: number; contentType: string };

/**
 * Storage adapter contract. The local driver ships with the project; an S3 /
 * Cloudflare R2 driver only has to implement these five methods (see
 * `S3StorageAdapter` below and the README for the swap-in instructions).
 */
export interface StorageAdapter {
  readonly driver: string;
  save(key: string, bytes: Buffer, contentType: string): Promise<void>;
  read(key: string): Promise<Buffer>;
  stat(key: string): Promise<StorageStat | null>;
  stream(key: string, start?: number, end?: number): Promise<ReadStream>;
  remove(key: string): Promise<void>;
}

const MIME_BY_EXT: Record<string, string> = {
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

export function contentTypeFor(key: string): string {
  return MIME_BY_EXT[path.extname(key).toLowerCase()] ?? "application/octet-stream";
}

/** Rejects traversal attempts before touching the filesystem. */
export function assertSafeKey(key: string): string {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\0")) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

class LocalStorageAdapter implements StorageAdapter {
  readonly driver = "local";
  private readonly root: string;

  constructor(root: string) {
    this.root = path.isAbsolute(root) ? root : path.join(process.cwd(), root);
  }

  private resolve(key: string): string {
    return path.join(this.root, assertSafeKey(key));
  }

  async save(key: string, bytes: Buffer): Promise<void> {
    const target = this.resolve(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }

  async read(key: string): Promise<Buffer> {
    return readFile(this.resolve(key));
  }

  async stat(key: string): Promise<StorageStat | null> {
    try {
      const info = await stat(this.resolve(key));
      if (!info.isFile()) return null;
      return { size: info.size, contentType: contentTypeFor(key) };
    } catch {
      return null;
    }
  }

  async stream(key: string, start?: number, end?: number): Promise<ReadStream> {
    return createReadStream(this.resolve(key), { start, end });
  }

  async remove(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }
}

/**
 * S3 / R2 driver skeleton. Install `@aws-sdk/client-s3`, set STORAGE_DRIVER=s3
 * plus the S3_* environment variables, then delegate the five methods below.
 * Kept intentionally isolated so nothing else in the app knows where bytes live.
 */
class S3StorageAdapter implements StorageAdapter {
  readonly driver = "s3";

  private fail(): never {
    throw new Error(
      "The S3 storage adapter is not configured. Install @aws-sdk/client-s3, set S3_BUCKET/S3_REGION/S3_ACCESS_KEY_ID/S3_SECRET_ACCESS_KEY, or use STORAGE_DRIVER=local.",
    );
  }

  async save(): Promise<void> {
    this.fail();
  }
  async read(): Promise<Buffer> {
    this.fail();
  }
  async stat(): Promise<StorageStat | null> {
    this.fail();
  }
  async stream(): Promise<ReadStream> {
    this.fail();
  }
  async remove(): Promise<void> {
    this.fail();
  }
}

const globalForStorage = globalThis as typeof globalThis & {
  __nocturneStorage?: StorageAdapter;
};

export const storage: StorageAdapter =
  globalForStorage.__nocturneStorage ??
  (env.storageDriver === "s3" ? new S3StorageAdapter() : new LocalStorageAdapter(env.storageDir));

globalForStorage.__nocturneStorage = storage;

export const audioKey = (fileName: string) => `audio/${fileName}`;
export const coverKey = (fileName: string) => `covers/${fileName}`;
