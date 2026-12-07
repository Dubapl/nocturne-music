"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { TrackList } from "@/components/music/track-list";
import { Cover } from "@/components/ui/cover";
import { CheckIcon, UploadIcon } from "@/components/ui/icons";
import { ApiClientError, api } from "@/lib/client/api";
import { classNames } from "@/lib/format";
import type { TrackDTO } from "@/lib/types";
import { toast } from "@/store/ui";

const ACCEPT = ".mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.flac,audio/*";
const MAX_BYTES = 25 * 1024 * 1024;

export function UploadForm({ uploads, userName }: { uploads: TrackDTO[]; userName: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<TrackDTO | null>(null);
  const [form, setForm] = useState({
    title: "",
    artistName: "",
    albumTitle: "",
    genre: "",
    mood: "Calm",
    lyrics: "",
  });

  const selectFile = (nextFile: File | null) => {
    if (!nextFile) return;
    if (nextFile.size > MAX_BYTES) {
      toast("That file is too large", { description: "Keep uploads under 25 MB.", tone: "error" });
      return;
    }
    setFile(nextFile);
    if (!form.title) {
      setForm((current) => ({
        ...current,
        title: nextFile.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
      }));
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) {
      toast("Choose an audio file first", { tone: "error" });
      return;
    }
    setSubmitting(true);
    setCreated(null);
    try {
      const body = new FormData();
      body.set("audio", file);
      if (cover) body.set("cover", cover);
      for (const [key, value] of Object.entries(form)) {
        if (value.trim()) body.set(key, value.trim());
      }
      const data = await api<{ track: TrackDTO; message: string }>("/api/tracks", {
        method: "POST",
        body,
      });
      setCreated(data.track);
      toast("Upload complete", { description: data.message, tone: "success" });
      setFile(null);
      setCover(null);
      setForm({ title: "", artistName: "", albumTitle: "", genre: "", mood: "Calm", lyrics: "" });
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    } catch (error) {
      toast(
        error instanceof ApiClientError ? error.message : "Upload failed. Try another file.",
        { tone: "error" },
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] py-4 lg:py-6">
      <header>
        <p className="eyebrow">Studio</p>
        <h1 className="display mt-2 text-[clamp(1.9rem,3.6vw,2.8rem)]">Upload a recording</h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
          Drop in an audio file and we will read its tags, duration and cover art. Everything is
          stored locally through the storage adapter, then streamed with HTTP range requests so
          scrubbing stays instant.
        </p>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <form onSubmit={submit} className="card rounded-3xl p-5">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              selectFile(event.dataTransfer.files?.[0] ?? null);
            }}
            className={classNames(
              "relative flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition-colors",
              dragging ? "border-sage bg-sage/5" : "border-line-strong bg-white/[0.02]",
            )}
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white/[0.05] text-sage">
              <UploadIcon size={20} />
            </span>
            <p className="mt-3 text-[13px] text-ink">
              {file ? file.name : "Drag an audio file here, or choose one"}
            </p>
            <p className="mt-1 text-[11px] text-faint">MP3 · AAC/M4A · OGG · WAV · FLAC — up to 25 MB</p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-4 rounded-full border border-line px-4 py-2 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              Choose file
            </button>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">Title</span>
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Read from file tags if left blank"
                className="w-full rounded-xl border border-line bg-black/25 px-3 py-2 text-[13px] text-ink outline-none focus:border-line-strong"
              />
            </label>
            <label>
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">Artist</span>
              <input
                value={form.artistName}
                onChange={(event) => setForm({ ...form, artistName: event.target.value })}
                placeholder={userName}
                className="w-full rounded-xl border border-line bg-black/25 px-3 py-2 text-[13px] text-ink outline-none focus:border-line-strong"
              />
            </label>
            <label>
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">Album</span>
              <input
                value={form.albumTitle}
                onChange={(event) => setForm({ ...form, albumTitle: event.target.value })}
                placeholder="Optional"
                className="w-full rounded-xl border border-line bg-black/25 px-3 py-2 text-[13px] text-ink outline-none focus:border-line-strong"
              />
            </label>
            <label>
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">Genre</span>
              <input
                value={form.genre}
                onChange={(event) => setForm({ ...form, genre: event.target.value })}
                placeholder="Ambient"
                className="w-full rounded-xl border border-line bg-black/25 px-3 py-2 text-[13px] text-ink outline-none focus:border-line-strong"
              />
            </label>
            <label>
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">Mood</span>
              <select
                value={form.mood}
                onChange={(event) => setForm({ ...form, mood: event.target.value })}
                className="w-full rounded-xl border border-line bg-black/25 px-3 py-2 text-[13px] text-ink outline-none focus:border-line-strong"
              >
                {["Calm", "Focused", "Sleepy", "Warm", "Reflective", "Hypnotic", "Wistful", "Hopeful"].map((mood) => (
                  <option key={mood} value={mood} className="bg-[#121721]">
                    {mood}
                  </option>
                ))}
              </select>
            </label>
            <label className="sm:col-span-2">
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">
                Lyrics (optional, LRC timestamps supported)
              </span>
              <textarea
                value={form.lyrics}
                onChange={(event) => setForm({ ...form, lyrics: event.target.value })}
                rows={4}
                placeholder="[00:12.0] A first line, timed for the Now Playing view"
                className="w-full resize-none rounded-xl border border-line bg-black/25 px-3 py-2 font-mono text-[12px] text-ink outline-none focus:border-line-strong"
              />
            </label>
            <label className="sm:col-span-2">
              <span className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-faint">
                Cover art (optional image)
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setCover(event.target.files?.[0] ?? null)}
                className="w-full rounded-xl border border-line bg-black/25 px-3 py-2 text-[12px] text-muted outline-none file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-[11px] file:text-ink"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || !file}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-[13px] font-medium text-canvas transition-opacity disabled:opacity-50"
          >
            {submitting ? "Reading metadata…" : "Publish to Nocturne"}
          </button>
        </form>

        <div className="space-y-4">
          {created ? (
            <div className="card rounded-3xl p-5">
              <p className="flex items-center gap-2 text-[12px] text-sage">
                <CheckIcon size={15} /> Published
              </p>
              <div className="mt-3 flex items-center gap-3">
                <Cover
                  seed={created.album?.coverSeed ?? created.id}
                  gradient={created.album?.coverGradient}
                  accent={created.album?.accent ?? created.artist.accent}
                  coverKey={created.album?.coverKey}
                  className="h-20 w-20"
                  rounded="rounded-xl"
                />
                <div className="min-w-0">
                  <p className="display truncate text-xl">{created.title}</p>
                  <p className="truncate text-[12px] text-muted">{created.artist.name}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-faint">
                    {created.genre} · {Math.floor(created.durationSec / 60)}:
                    {String(created.durationSec % 60).padStart(2, "0")}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-muted">
                It is already streaming from your local storage adapter. Find it in search and add it
                to a playlist.
              </p>
            </div>
          ) : (
            <div className="card rounded-3xl p-5">
              <p className="eyebrow">How it works</p>
              <ul className="mt-3 space-y-3 text-[12px] leading-relaxed text-muted">
                <li className="flex gap-2">
                  <span className="text-sage">01</span> Audio is written through the storage adapter
                  (local disk by default, S3/R2 swappable).
                </li>
                <li className="flex gap-2">
                  <span className="text-sage">02</span> Metadata is extracted with music-metadata —
                  duration, title, artist, genre and embedded cover.
                </li>
                <li className="flex gap-2">
                  <span className="text-sage">03</span> The stream route serves byte ranges, so the
                  player can seek instantly.
                </li>
              </ul>
            </div>
          )}

          <div className="card rounded-3xl p-5">
            <p className="eyebrow">Your uploads</p>
            <div className="mt-2">
              {uploads.length === 0 ? (
                <p className="py-6 text-center text-[12px] text-muted">
                  Nothing uploaded yet. Your recordings will appear here.
                </p>
              ) : (
                <TrackList
                  tracks={uploads}
                  contextLabel="Your uploads"
                  showAlbum={false}
                  showCover
                  showHeader={false}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
