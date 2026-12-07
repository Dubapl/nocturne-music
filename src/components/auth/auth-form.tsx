"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Cover } from "@/components/ui/cover";
import { SparkleIcon, WaveIcon } from "@/components/ui/icons";
import { ApiClientError, api } from "@/lib/client/api";
import { toast } from "@/store/ui";

type Mode = "login" | "register";

const DEMO = { email: "mira@nocturne.fm", password: "latenight" };

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const finish = (name: string) => {
    toast(mode === "login" ? `Welcome back, ${name.split(" ")[0]}` : `Welcome to Nocturne, ${name.split(" ")[0]}`, {
      description: "Your library is synced.",
      tone: "success",
    });
    router.push(next);
    router.refresh();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload =
        mode === "login"
          ? { email: form.email, password: form.password }
          : { name: form.name, email: form.email, password: form.password };
      const data = await api<{ user: { name: string } }>(
        mode === "login" ? "/api/auth/login" : "/api/auth/register",
        { method: "POST", json: payload },
      );
      finish(data.user.name);
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const demoLogin = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const data = await api<{ user: { name: string } }>("/api/auth/login", {
        method: "POST",
        json: DEMO,
      });
      finish(data.user.name);
    } catch {
      setError("The demo account is not available. Restart the app to reseed the catalog.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-stretch">
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <WaveIcon size={17} className="text-sage" />
          <span className="display text-lg">nocturne</span>
        </div>
        <h1 className="display mt-6 text-3xl leading-tight sm:text-4xl">
          {mode === "login" ? "Welcome back to the quiet" : "Make a room of your own"}
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          {mode === "login"
            ? "Sign in to sync your likes, playlists and listening history across every page."
            : "Create an account to like tracks, build playlists, follow artists and upload your own recordings."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          {mode === "register" && (
            <label className="block">
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">Name</span>
              <input
                required
                minLength={2}
                maxLength={60}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                autoComplete="name"
                className="w-full rounded-xl border border-line bg-black/25 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-line-strong"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">Email</span>
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              autoComplete="email"
              className="w-full rounded-xl border border-line bg-black/25 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-line-strong"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">
              Password {mode === "register" && <span className="text-faint">(8+ characters)</span>}
            </span>
            <input
              required
              type="password"
              minLength={mode === "register" ? 8 : 1}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="w-full rounded-xl border border-line bg-black/25 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-line-strong"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-rose/30 bg-rose/10 px-3 py-2 text-[12px] text-rose">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-ink px-4 py-3 text-[13px] font-medium text-canvas transition-opacity disabled:opacity-60"
          >
            {submitting ? "One moment…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => void demoLogin()}
          disabled={submitting}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 text-[12px] text-muted transition-colors hover:border-line-strong hover:text-ink disabled:opacity-60"
        >
          <SparkleIcon size={13} /> Use the demo account (Mira)
        </button>

        <p className="mt-5 text-center text-[12px] text-muted">
          {mode === "login" ? (
            <>
              New here?{" "}
              <Link href="/register" className="text-ink underline underline-offset-4">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already listening?{" "}
              <Link href="/login" className="text-ink underline underline-offset-4">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>

      <div className="relative hidden overflow-hidden rounded-3xl border border-line lg:block">
        <Cover
          seed={mode === "login" ? "auth-night" : "auth-morning"}
          accent={mode === "login" ? "indigo" : "sage"}
          className="absolute inset-0 h-full w-full"
          rounded="rounded-3xl"
        />
        <div className="relative flex h-full flex-col justify-end p-8">
          <p className="eyebrow text-white/60">Midnight calm</p>
          <p className="display mt-3 max-w-xs text-3xl leading-tight text-white">
            Engineered for long listening sessions — warm charcoal, soft type, zero halation.
          </p>
          <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-white/70">
            Three palettes, one stubborn commitment: nothing in the interface should ever make you
            squint at 2am.
          </p>
          <div className="mt-6 flex gap-2">
            {["#0B0E14", "#121721", "#9CC4AE", "#E3B37A", "#9AA6F2"].map((color) => (
              <span
                key={color}
                className="h-6 w-6 rounded-full border border-white/20"
                style={{ backgroundColor: color }}
                aria-label={`Palette swatch ${color}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
