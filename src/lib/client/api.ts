"use client";

import type { ApiErrorPayload } from "@/lib/types";

export class ApiClientError extends Error {
  status: number;
  code?: string;
  details?: ApiErrorPayload["details"];

  constructor(status: number, payload: ApiErrorPayload | null) {
    super(payload?.error ?? "Something went wrong.");
    this.status = status;
    this.code = payload?.code;
    this.details = payload?.details ?? null;
  }
}

let refreshing: Promise<boolean> | null = null;

async function attemptRefresh(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

type RequestOptions = Omit<RequestInit, "body"> & { json?: unknown; body?: BodyInit | null };

/** Fetch wrapper: JSON in/out, cookie auth, one transparent refresh retry. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json, headers, ...rest } = options;
  const requestHeaders = new Headers(headers);
  let body = rest.body ?? null;
  if (json !== undefined) {
    body = JSON.stringify(json);
    requestHeaders.set("Content-Type", "application/json");
  }

  let response = await fetch(path, {
    ...rest,
    body,
    headers: requestHeaders,
    credentials: "same-origin",
  });

  if (response.status === 401) {
    const refreshed = await attemptRefresh();
    if (refreshed) {
      response = await fetch(path, {
        ...rest,
        body,
        headers: requestHeaders,
        credentials: "same-origin",
      });
    }
  }

  if (!response.ok) {
    let payload: ApiErrorPayload | null = null;
    try {
      payload = (await response.json()) as ApiErrorPayload;
    } catch {
      payload = null;
    }
    throw new ApiClientError(response.status, payload);
  }

  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return (await response.text()) as unknown as T;
  return (await response.json()) as T;
}

export const apiUrl = (path: string) => path;
