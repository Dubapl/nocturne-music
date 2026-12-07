# Nocturne — Midnight Calm Music Streaming

A complete, production-grade music streaming application: Next.js App Router + TypeScript +
PostgreSQL/Drizzle, a persistent global audio player, range-based streaming, real uploads with
metadata extraction, playlist CRUD, fuzzy search, and a signature low-strain “Midnight Calm” night
theme with two alternate palettes.

Everything runs locally with **zero external media**: the seed step renders real, seekable WAV audio
with a built-in ambient synthesizer, so playback, scrubbing and range requests work out of the box.

---

## 1. Architecture, design system & folder structure

### Architecture

```
Browser (React 19 + Zustand)
├── AppShell (server)  → sidebar / topbar / mobile nav / player chrome
├── PlayerProvider     → one module-level HTMLAudioElement, survives every route change
├── zustand stores     → player state (queue, shuffle, repeat, volume) + UI state (toasts, theme, drawers)
└── fetch → Route Handlers (Node runtime)
            ├── zod validation + rate limiting + JSON error envelope
            ├── auth: bcrypt hashes, JWT access token (15m) + rotating refresh token (30d, hashed in DB)
            ├── services (queries/DTO mapping) → Drizzle ORM → PostgreSQL
            └── storage adapter (local disk by default; S3/R2 swappable) → /api/stream range responses
```

* **No duplicated audio element.** The `<audio>` object lives in `src/store/player.ts`, outside React
  trees, so navigation never interrupts playback.
* **Server components read; APIs mutate.** Pages fetch through `src/lib/services/*`; client mutations
  go through REST route handlers with a consistent `{ error, code, details }` envelope.
* **One projection for tracks.** `trackSelection()` in `src/lib/services/tracks.ts` is the only place
  track joins (artist, album, liked flag) are defined, so every list renders identical DTOs.
* **Self-healing bootstrap.** `ensureSeeded()` creates the schema (`CREATE TABLE IF NOT EXISTS`) and
  seeds the catalog exactly once per database, guarded by an advisory lock + `app_meta.seed_version`.
  `npx drizzle-kit push` is still the canonical migration step.

### Midnight Calm design tokens

| Token | Midnight (default) | Dusk | Daylight |
| --- | --- | --- | --- |
| `--surface-0` page | `#0B0E14` | `#16130F` | `#F2EFE8` |
| `--surface-1` card | `#121721` | `#1E1A16` | `#FAF8F3` |
| `--surface-2` raised | `#1A2130` | `#27221D` | `#FFFFFF` |
| `--text-strong` | `#E6EAF2` (soft off-white) | `#F0E9DF` | `#232629` |
| `--text-muted` | `#98A2B5` | `#B7AA9B` | `#646B73` |
| `--line` | `rgba(230,234,242,.09)` | `rgba(240,233,223,.10)` | `rgba(35,38,43,.12)` |
| `--accent` (sage) | `#9CC4AE` | `#E3B37A` | `#4F7D67` |

* Muted **sage / amber / indigo / rose** accents map to album and artist palettes.
* Frosted-glass elevation: `.glass` / `.glass-strong` (20–28px blur + saturated backdrop).
* Ambient adaptive glow: the active track’s cover accent writes `--ambient`, `--ambient-soft`,
  `--accent` onto `<html>`, so the whole UI warms/cools with the music.
* Fine film grain (`body::after`), warm radial light, no pure black, no pure white type.
* Theme is applied before paint by a blocking inline script (`localStorage.nocturne.theme`), so there
  is no flash of the wrong theme. Toggle in the sidebar (3-way) or top bar (cycle).

### Folder structure

```
.
├── docker-compose.yml          # one-command PostgreSQL 16
├── drizzle.config.json         # drizzle-kit push/generate config
├── next.config.ts              # security headers, serverExternalPackages
├── .env.example                # every secret + storage toggle
├── setup.sh                    # install → env → DB → schema
├── scripts/seed.mjs            # POST /api/dev/seed helper
├── storage/                    # local storage adapter root
│   ├── audio/                  # generated + uploaded audio
│   └── covers/                 # uploaded cover art
└── src
    ├── app
    │   ├── layout.tsx           # PlayerProvider + AppShell + theme bootstrap
    │   ├── page.tsx             # Home
    │   ├── album/[id]/page.tsx
    │   ├── artist/[id]/page.tsx
    │   ├── playlist/[id]/page.tsx
    │   ├── search/page.tsx      # instant debounced search + browse
    │   ├── library/page.tsx     # liked / playlists / albums / following / history
    │   ├── upload/page.tsx
    │   ├── login|register/page.tsx
    │   ├── loading.tsx, not-found.tsx, globals.css
    │   └── api
    │       ├── auth/{register,login,refresh,logout,me}/route.ts
    │       ├── tracks/route.ts            # GET list · POST multipart upload
    │       ├── tracks/[id]/route.ts
    │       ├── stream/[id]/route.ts       # HTTP Range: 206 / 416 / 200 + HEAD
    │       ├── search/route.ts            # ILIKE + bigram fuzzy fallback
    │       ├── playlists/route.ts
    │       ├── playlists/[id]/route.ts
    │       ├── playlists/[id]/tracks/route.ts  # add / remove / reorder
    │       ├── likes/route.ts
    │       ├── albums/[id]/route.ts, albums/[id]/save/route.ts
    │       ├── artists/[id]/route.ts, artists/[id]/follow/route.ts
    │       ├── history/route.ts
    │       ├── media/cover/[...key]/route.ts
    │       ├── dev/seed/route.ts
    │       └── health/route.ts
    ├── components
    │   ├── layout/    app-shell · sidebar · topbar · mobile-nav
    │   ├── player/    player-provider · player-bar · seek-bar · controls · queue-drawer · now-playing
    │   ├── music/     track-row · track-list · play-button · cards · like-button · add-to-playlist
    │   ├── playlist/  playlist-view (rename, delete, reorder, remove, add)
    │   ├── library/   library-view (tabs, create playlist)
    │   ├── search/    search-view
    │   ├── upload/    upload-form
    │   ├── auth/      auth-form
    │   └── ui/        cover · icons · theme-switcher · toaster · skeleton · greeting
    ├── db/            index.ts (pooled Drizzle) · schema.ts (12 tables)
    ├── lib
    │   ├── auth.ts          bcrypt + jose JWT + refresh rotation + cookies
    │   ├── http.ts          ApiError, JSON envelope, zod parsing, rate limiter, CORS
    │   ├── validation.ts    zod schemas for every payload
    │   ├── storage.ts       StorageAdapter interface + local driver + S3/R2 seam
    │   ├── audio-synth.ts   deterministic WAV renderer (pads, bass, arps, tape noise)
    │   ├── audio-files.ts   lazy render-on-first-play cache
    │   ├── seed/{catalog,index}.ts
    │   ├── services/{tracks,catalog}.ts
    │   ├── session.ts, env.ts, format.ts, types.ts, waveform.ts
    │   └── client/{api,play-collection}.ts  (refresh-aware fetch wrapper)
    └── store/         player.ts (audio + queue) · ui.ts (toasts, theme, drawers)
```

### Database schema (12 tables)

`users`, `refresh_tokens`, `artists`, `albums`, `tracks`, `playlists`, `playlist_tracks`,
`liked_tracks`, `saved_albums`, `followed_artists`, `listening_history`, `app_meta`.
Constraints cover unique emails/slugs, unique playlist membership, and cascading deletes.

### Seed catalog

8 artists · 10 releases · 26 tracks (realistic durations, play counts, LRC lyrics) · 6 editorial
playlists · demo user **Mira Solis** with 8 likes, a playlist, 3 saved albums, 3 follows and 8 history
entries. `GENRES` powers the 8 browse cards (mood photography via remote Pexels URLs).

---

## 2. Running it

### Requirements

Node.js 20+, npm, PostgreSQL 14+ (or Docker).

```bash
# 1. Configure
cp .env.example .env

# 2. Dependencies
npm install

# 3. Database (choose one)
docker compose up -d db
# or use your own Postgres and set DATABASE_URL

# 4. Schema (optional — the app also bootstraps itself on first request)
npx drizzle-kit push

# 5. Run
npm run dev            # development
npm run build && npm run start   # production
```

`./setup.sh` performs steps 1–4 automatically and prints the demo credentials.

On the **first request** the server creates any missing tables and seeds the catalog. On the **first
play** of a seeded track, 16 kHz WAV audio is synthesized into `storage/audio/` and cached; uploaded
files are written directly.

### Demo account

```
email:    mira@nocturne.fm
password: latenight
```
Or press **“Use the demo account (Mira)”** on the sign-in page. Guests can browse, search and stream;
likes, playlists, follows, history and uploads require an account.

### Environment variables

| Key | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | HS256 signing secrets (long random strings in prod) |
| `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL` | seconds (default 900 / 30 days) |
| `STORAGE_DRIVER` | `local` (default) or `s3` |
| `STORAGE_LOCAL_DIR` | local adapter root (default `storage`) |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | S3/R2 credentials for the drop-in adapter |
| `COOKIE_SECURE` | set `1` when serving over HTTPS |
| `SEED_TOKEN` | optional header (`x-seed-token`) required by `POST /api/dev/seed` |
| `CORS_ORIGIN` | allow-list origin for API media responses (default `*`) |
| `NEXT_PUBLIC_APP_NAME` | display name |

### Swapping storage for S3 / Cloudflare R2

`src/lib/storage.ts` exposes one interface (`save`, `read`, `stat`, `stream`, `remove`). Everything
else in the app only talks to that interface. Implement the five methods in `S3StorageAdapter` with
`@aws-sdk/client-s3` (`PutObjectCommand`, `GetObjectCommand` with `Range`, `HeadObjectCommand`,
`DeleteObjectCommand`), set `STORAGE_DRIVER=s3`, and audio/cover routes keep working — including range
streaming, because `stream(key, start, end)` simply forwards the byte window.

---

## 3. API surface

| Method(s) | Route | Notes |
| --- | --- | --- |
| `POST` | `/api/auth/register` | zod-validated, bcrypt (cost 11), sets access + refresh cookies |
| `POST` | `/api/auth/login` | rate-limited 12 / 10 min / IP |
| `POST` | `/api/auth/refresh` | rotates refresh token (hashed in DB, old one revoked) |
| `POST` | `/api/auth/logout` | revokes refresh token, clears cookies |
| `GET` `PATCH` | `/api/auth/me` | protected profile read / update (name, bio, accent) |
| `GET` | `/api/tracks` | catalog list (+ `genre`, `limit`) |
| `POST` | `/api/tracks` | multipart upload; MP3/AAC/M4A/OGG/WAV/FLAC, ≤25 MB, music-metadata extraction, optional embedded/upload cover |
| `GET` | `/api/tracks/:id` | track DTO + stream URL |
| `GET` `HEAD` | `/api/stream/:id` | `206 Partial Content` + `Content-Range`, `416` for bad ranges, `Accept-Ranges: bytes` |
| `GET` | `/api/search?q=` | tracks/artists/albums/playlists + typo-tolerant bigram fallback |
| `GET` `POST` | `/api/playlists` | mine + editorial / create |
| `GET` `PATCH` `DELETE` | `/api/playlists/:id` | detail / rename / delete (owner only) |
| `GET` `POST` `PATCH` `DELETE` | `/api/playlists/:id/tracks` | list / add / reorder (`trackIds`) / remove (`?trackId=`) |
| `GET` `POST` `DELETE` | `/api/likes` | liked tracks / like / unlike |
| `GET` `POST` | `/api/history` | recent distinct plays / record a play (+ increments play count) |
| `POST` | `/api/albums/:id/save`, `/api/artists/:id/follow` | toggles |
| `GET` | `/api/albums/:id`, `/api/artists/:id` | album + tracklist, artist + top tracks + discography |
| `GET` | `/api/media/cover/*` | cover bytes via storage adapter |
| `POST` | `/api/dev/seed` | idempotent seed trigger |
| `GET` | `/api/health` | DB liveness probe |

**Error envelope:** `{ "error": string, "code": string, "details"?: unknown }` with 400/401/403/404/
409/416/429/500. Rate limits: register 8/10 min, login 12/10 min, uploads 12/hour/user, likes
120/min/user, history 240/min/user, search 240/min/IP.

**Security:** bcrypt password hashes, HTTP-only `SameSite=Lax` cookies (add `Secure` via
`COOKIE_SECURE=1`), short-lived access JWTs + revocable hashed refresh tokens, zod on every payload,
ownership checks on playlist mutations, storage-key traversal guards, security headers in
`next.config.ts`, no secrets in client bundles.

---

## 4. Verification checklist

### Start & seed
```bash
docker compose up -d db
npx drizzle-kit push
npm run build && npm run start          # or: npm run dev
curl -s localhost:3000/api/health       # {"ok":true}
curl -s -X POST localhost:3000/api/dev/seed
# expected: {"ok":true,"seedVersion":"nocturne-2026-03-v1"}
psql "$DATABASE_URL" -c "select count(*) from tracks;"   # 26 (plus uploads)
```

### Auth (register / login / protected / refresh)
```bash
curl -i -c /tmp/c.txt -X POST localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Test Listener","email":"test@nocturne.fm","password":"secret123"}'   # 201 + Set-Cookie ×2
curl -s localhost:3000/api/auth/me                                                 # 401 {"code":"unauthorized"} without cookie
curl -s -b /tmp/c.txt localhost:3000/api/auth/me                                   # 200 user
curl -i -b /tmp/c.txt -c /tmp/c.txt -X POST localhost:3000/api/auth/refresh        # 200, rotated token
curl -i -b /tmp/c.txt -X POST localhost:3000/api/auth/logout                       # 200, cookies cleared
```

### Range streaming (the important one)
```bash
TID=$(curl -s 'localhost:3000/api/search?q=glass' | python3 -c "import sys,json;print(json.load(sys.stdin)['tracks'][0]['id'])")
curl -sI localhost:3000/api/stream/$TID | grep -Ei 'accept-ranges|content-type'    # bytes · audio/wav
curl -s -D - -o /dev/null -H 'Range: bytes=0-1023' localhost:3000/api/stream/$TID | grep -Ei 'HTTP/|content-range|content-length'
# HTTP/1.1 206 Partial Content · content-range: bytes 0-1023/… · content-length: 1024
curl -s -o /dev/null -w '%{http_code}\n' -H 'Range: bytes=999999999-' localhost:3000/api/stream/$TID   # 416
```

### Upload with metadata extraction
```bash
curl -s -b /tmp/c.txt -X POST localhost:3000/api/tracks \
  -F 'audio=@/path/to/song.mp3' -F 'genre=Ambient' -F 'mood=Calm'
# 201 {"track":{...,"durationSec":…},"message":"… is in your library."}
# unsupported type → 400, missing file → 400, >25 MB → 400
```

### Playlist CRUD
```bash
PL=$(curl -s -b /tmp/c.txt -X POST localhost:3000/api/playlists -H 'Content-Type: application/json' -d '{"name":"Verification"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['playlist']['id'])")
curl -s -b /tmp/c.txt -X POST localhost:3000/api/playlists/$PL/tracks -H 'Content-Type: application/json' -d "{\"trackId\":\"$TID\"}"
curl -s -b /tmp/c.txt -X PATCH localhost:3000/api/playlists/$PL -H 'Content-Type: application/json' -d '{"name":"Verification (renamed)"}'
curl -s -b /tmp/c.txt -X DELETE localhost:3000/api/playlists/$PL
```
The same operations are available in the UI on `/playlist/[id]` (edit, delete, ↑/↓ reorder, remove,
add from suggestions).

### Search
```bash
curl -s 'localhost:3000/api/search?q=glass'     # track + album
curl -s 'localhost:3000/api/search?q=gals'      # fuzzy fallback still finds Glass Harbour
curl -s 'localhost:3000/api/search?q=sleepy'    # mood match
```
In the browser, `/search` debounces at 220 ms and updates categories live.

### Midnight Calm theme
1. Sidebar bottom → **Midnight / Dusk / Daylight** segmented control (or the top-bar cycle button).
2. Reload → theme persists with no flash (inline script before paint).
3. Play a track → page glow warms to the album accent; the player bar, cards and rings shift.
4. `/album/...` and Now Playing inherit the album gradient.

### Uninterrupted playback across routes
1. Sign in (demo account), play **Deep Focus Drift** from Home.
2. Navigate Home → Search → Library → an album → a playlist → artist.
3. Audio keeps playing and the bar stays mounted; open **Queue** (`Q`) and **Now Playing** (cover or
   Expand) and confirm the timeline and lyrics continue.
4. Shortcuts: `Space` play/pause, `←`/`→` seek ∓10 s, `M` mute, `S` shuffle, `R` repeat
   (off → all → one), `Q` queue, `/` focus search, `Esc` close overlays.
5. Refresh the page → volume/mute restore from `localStorage`.

### Responsive & polish
* < 1024 px: bottom tab navigation + slim player + full-screen Now Playing; ≥ 1024 px: sidebar + full
  transport.
* Skeletons appear on route loading and during instant search; toasts confirm likes, playlist edits,
  uploads and failures.
* `/library` and `/upload` redirect to `/login?next=…` when signed out.

---

## Notes & limits

* Seeded audio is procedurally synthesized ambience (mono 16 kHz WAV). Uploaded files are stored
  byte-for-byte in their original format, so MP3/AAC/OGG/FLAC playback uses native browser decoding.
* `storage/` is intentionally git-ignored (except `.gitkeep`); seed audio regenerates on demand.
* Rate limiting is in-memory, per process — swap `rateLimit()` in `src/lib/http.ts` for Redis in a
  multi-instance deployment.
* This is a single-tenant, local-first product demo: no payment, no DRM, and uploaded music is assumed
  to be owned by the uploader.
