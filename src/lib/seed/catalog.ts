/**
 * Editorial seed catalog for Nocturne. All audio is rendered procedurally at
 * first play (see src/lib/audio-synth.ts), so streaming works offline.
 */

export const GRADIENTS: Record<string, string> = {
  sage: "radial-gradient(120% 120% at 20% 15%, #2C3B34 0%, #1A2621 42%, #0E1512 100%), linear-gradient(150deg, #9CC4AE 0%, #4E6B5E 58%, #16201B 100%)",
  amber:
    "radial-gradient(120% 120% at 25% 10%, #3A2C1D 0%, #241B13 45%, #120E0A 100%), linear-gradient(150deg, #E3B37A 0%, #8A6234 55%, #241B13 100%)",
  indigo:
    "radial-gradient(120% 120% at 20% 20%, #232A47 0%, #161B2C 45%, #0B0E18 100%), linear-gradient(150deg, #9AA6F2 0%, #4C5794 55%, #161B2C 100%)",
  rose:
    "radial-gradient(120% 120% at 25% 15%, #382530 0%, #221722 45%, #120C12 100%), linear-gradient(150deg, #D89AA6 0%, #8A5A67 55%, #221722 100%)",
};

export function gradientFor(accent: string): string {
  return GRADIENTS[accent] ?? GRADIENTS.sage;
}

export const GENRES = [
  {
    slug: "ambient",
    name: "Ambient Drift",
    blurb: "Long-form pads, no rush",
    accent: "sage",
    image: "https://images.pexels.com/photos/5874176/pexels-photo-5874176.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  },
  {
    slug: "neo-soul",
    name: "Late Night Neo-Soul",
    blurb: "Warm keys, close vocals",
    accent: "amber",
    image: "https://images.pexels.com/photos/19311568/pexels-photo-19311568.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  },
  {
    slug: "piano",
    name: "Rainy Piano",
    blurb: "Slow rooms and soft hammers",
    accent: "indigo",
    image: "https://images.pexels.com/photos/12500608/pexels-photo-12500608.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  },
  {
    slug: "focus",
    name: "Deep Focus",
    blurb: "Texture for the long hours",
    accent: "indigo",
    image: "https://images.pexels.com/photos/9573973/pexels-photo-9573973.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  },
  {
    slug: "dream-pop",
    name: "Dream Pop",
    blurb: "Reverb with a heartbeat",
    accent: "rose",
    image: "https://images.pexels.com/photos/6063600/pexels-photo-6063600.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  },
  {
    slug: "night-jazz",
    name: "Night Jazz",
    blurb: "Brushed drums, low light",
    accent: "amber",
    image: "https://images.pexels.com/photos/17077989/pexels-photo-17077989.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  },
  {
    slug: "slow-techno",
    name: "Slow Techno",
    blurb: "Distance, pulse, mist",
    accent: "indigo",
    image: "https://images.pexels.com/photos/6321745/pexels-photo-6321745.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  },
  {
    slug: "bedroom-folk",
    name: "Bedroom Folk",
    blurb: "Quiet guitars, honest takes",
    accent: "sage",
    image: "https://images.pexels.com/photos/5874176/pexels-photo-5874176.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200&sat=-40",
  },
];

export type SeedArtist = {
  name: string;
  slug: string;
  accent: string;
  monthlyListeners: number;
  bio: string;
};

export type SeedAlbum = {
  title: string;
  slug: string;
  artistSlug: string;
  kind: "album" | "ep" | "single";
  releaseDate: string;
  accent: string;
  coverSeed: string;
  description: string;
  tracks: SeedTrack[];
};

export type SeedTrack = {
  title: string;
  durationSec: number;
  genre: string;
  mood: string;
  plays: number;
  lyrics?: string;
  explicit?: boolean;
};

export const ARTISTS: SeedArtist[] = [
  {
    name: "Aiko Mori",
    slug: "aiko-mori",
    accent: "sage",
    monthlyListeners: 842_300,
    bio: "Tokyo-born, Reykjavík-based producer building slow electronic rooms out of tape hiss, felt piano and field recordings. Aiko records most of her albums between 1am and 4am, and it shows.",
  },
  {
    name: "The Quiet Hours",
    slug: "the-quiet-hours",
    accent: "indigo",
    monthlyListeners: 1_240_500,
    bio: "A dream-pop duo who write songs about the ten minutes before sleep. Dense reverb, brushed percussion, and melodies that feel like a memory of a melody.",
  },
  {
    name: "Leif Anderson",
    slug: "leif-anderson",
    accent: "amber",
    monthlyListeners: 512_800,
    bio: "A pianist from Bergen who records on a 1911 upright with the window open. Rain, pedals, and no click track.",
  },
  {
    name: "Sable York",
    slug: "sable-york",
    accent: "rose",
    monthlyListeners: 690_100,
    bio: "Neo-soul singer and arranger from south London. Warm Rhodes, close-mic vocals, lyrics that arrive like late-night texts.",
  },
  {
    name: "Noor Haddad",
    slug: "noor-haddad",
    accent: "indigo",
    monthlyListeners: 388_400,
    bio: "Slow techno and dub techno from Amman. Noor builds tracks at 100 BPM and lets the delays do the dancing.",
  },
  {
    name: "Juniper Vale",
    slug: "juniper-vale",
    accent: "sage",
    monthlyListeners: 274_900,
    bio: "Bedroom folk recorded on a four-track in a converted porch in Oregon. Fingerpicked guitar, room noise, one microphone.",
  },
  {
    name: "Ember & Ash",
    slug: "ember-and-ash",
    accent: "amber",
    monthlyListeners: 431_200,
    bio: "A late-night jazz quartet with a residency in a basement bar with no sign on the door. Their records sound like the third set.",
  },
  {
    name: "Cassian Wren",
    slug: "cassian-wren",
    accent: "rose",
    monthlyListeners: 199_700,
    bio: "Modern classical composer writing small pieces for strings, prepared piano and empty halls.",
  },
];

const LYRICS: Record<string, string> = {
  "Glass Harbour": `[00:04.0] The harbour keeps its lights on low
[00:16.0] A ferry hums somewhere below
[00:28.0] I count the minutes, let them go
[00:42.0] The water does the rest, you know
[00:58.0] No one is waiting up for me
[01:14.0] The city breathes out, slow and free
[01:32.0] I'll take the long way by the sea
[01:50.0] And let the quiet finish me`,
  "Blue Hour Static": `[00:03.0] Static on the radio
[00:14.0] Half a song I used to know
[00:27.0] Blue hour, everything is slow
[00:40.0] You said you'd call, you didn't though
[00:56.0] And still the room turns violet
[01:12.0] I keep the window open yet
[01:28.0] Somewhere a signal finds the wire
[01:46.0] Somewhere a small and stubborn fire`,
  "Paper Lantern": `[00:04.0] Hold it up against the dark
[00:18.0] Paper lantern, glowing arc
[00:32.0] Everything we said was true
[00:46.0] In the warm and borrowed blue
[01:02.0] If it burns, it burns so bright
[01:18.0] We were never meant for light
[01:34.0] Still I carry it with me
[01:52.0] Softly, softly, carefully`,
  "Amber Interlude": `[00:05.0] Amber on the kitchen floor
[00:18.0] Nothing left to argue for
[00:31.0] The kettle's small and patient song
[00:45.0] Says it's late, says we're not wrong
[01:00.0] Let the evening take its time
[01:16.0] Every quiet thing is mine`,
  "Rain on the Upright": `[00:06.0] (piano, rain)
[00:24.0] The window will not close
[00:44.0] The keys have all gone soft
[01:06.0] Somewhere the streetlight hums along
[01:30.0] Play it slower
[01:48.0] Play it once more`,
  "Slow Freight": `[00:05.0] Somewhere past the yards at night
[00:20.0] Steel and shadow, borrowed light
[00:36.0] I don't need to know the place
[00:54.0] Just the rhythm, just the pace
[01:14.0] Let it carry, let it moan
[01:34.0] Take the long way home`,
};

export const ALBUMS: SeedAlbum[] = [
  {
    title: "Glass Harbour",
    slug: "glass-harbour",
    artistSlug: "aiko-mori",
    kind: "album",
    releaseDate: "2025-10-17",
    accent: "sage",
    coverSeed: "glass-harbour",
    description: "Nine nights of recording beside the water in Reykjavík, distilled into eight slow-moving rooms.",
    tracks: [
      { title: "Glass Harbour", durationSec: 168, genre: "Ambient", mood: "Calm", plays: 1_842_340, lyrics: LYRICS["Glass Harbour"] },
      { title: "Low Tide Signal", durationSec: 142, genre: "Ambient", mood: "Focused", plays: 964_120 },
      { title: "Harbour Lights, 3am", durationSec: 155, genre: "Ambient", mood: "Sleepy", plays: 720_880 },
    ],
  },
  {
    title: "Blue Hour Static",
    slug: "blue-hour-static",
    artistSlug: "the-quiet-hours",
    kind: "album",
    releaseDate: "2026-01-23",
    accent: "indigo",
    coverSeed: "blue-hour-static",
    description: "Ten songs about the ten minutes before sleep, recorded between two apartments and a rehearsal room.",
    tracks: [
      { title: "Blue Hour Static", durationSec: 136, genre: "Dream Pop", mood: "Wistful", plays: 2_980_540, lyrics: LYRICS["Blue Hour Static"] },
      { title: "Paper Lantern", durationSec: 151, genre: "Dream Pop", mood: "Warm", plays: 1_654_200, lyrics: LYRICS["Paper Lantern"] },
      { title: "Half Asleep", durationSec: 124, genre: "Dream Pop", mood: "Sleepy", plays: 892_760 },
    ],
  },
  {
    title: "Rain on the Upright",
    slug: "rain-on-the-upright",
    artistSlug: "leif-anderson",
    kind: "ep",
    releaseDate: "2025-11-07",
    accent: "amber",
    coverSeed: "rain-upright",
    description: "Four improvisations recorded on a 1911 upright with the window open to a Bergen rainstorm.",
    tracks: [
      { title: "Rain on the Upright", durationSec: 173, genre: "Piano", mood: "Reflective", plays: 1_210_450, lyrics: LYRICS["Rain on the Upright"] },
      { title: "Open Window", durationSec: 149, genre: "Piano", mood: "Calm", plays: 640_300 },
      { title: "Bergen, Late", durationSec: 161, genre: "Piano", mood: "Reflective", plays: 421_980 },
    ],
  },
  {
    title: "Amber Interlude",
    slug: "amber-interlude",
    artistSlug: "sable-york",
    kind: "album",
    releaseDate: "2025-09-12",
    accent: "rose",
    coverSeed: "amber-interlude",
    description: "Rhodes, close vocals and arrangements that leave the room for you to breathe.",
    tracks: [
      { title: "Amber Interlude", durationSec: 132, genre: "Neo-Soul", mood: "Warm", plays: 1_920_100, lyrics: LYRICS["Amber Interlude"] },
      { title: "Kitchen Floor", durationSec: 158, genre: "Neo-Soul", mood: "Wistful", plays: 1_142_640 },
      { title: "Slow Freight", durationSec: 145, genre: "Neo-Soul", mood: "Calm", plays: 760_900, lyrics: LYRICS["Slow Freight"] },
    ],
  },
  {
    title: "Dub Rooms",
    slug: "dub-rooms",
    artistSlug: "noor-haddad",
    kind: "album",
    releaseDate: "2025-12-05",
    accent: "indigo",
    coverSeed: "dub-rooms",
    description: "Five slow techno tracks recorded in one take, then left in the delay for a week.",
    tracks: [
      { title: "Room 1: Concrete", durationSec: 166, genre: "Slow Techno", mood: "Focused", plays: 1_044_780 },
      { title: "Room 2: Steam", durationSec: 152, genre: "Slow Techno", mood: "Focused", plays: 688_220 },
      { title: "Room 3: Distance", durationSec: 171, genre: "Slow Techno", mood: "Hypnotic", plays: 512_640 },
    ],
  },
  {
    title: "Porch Light",
    slug: "porch-light",
    artistSlug: "juniper-vale",
    kind: "ep",
    releaseDate: "2026-02-06",
    accent: "sage",
    coverSeed: "porch-light",
    description: "Four-track recordings from a converted porch: guitar, voice, rain, nothing else.",
    tracks: [
      { title: "Porch Light", durationSec: 128, genre: "Bedroom Folk", mood: "Warm", plays: 842_120 },
      { title: "Two Towns Over", durationSec: 141, genre: "Bedroom Folk", mood: "Wistful", plays: 468_340 },
      { title: "Small Hours", durationSec: 119, genre: "Bedroom Folk", mood: "Calm", plays: 311_990 },
    ],
  },
  {
    title: "Third Set",
    slug: "third-set",
    artistSlug: "ember-and-ash",
    kind: "album",
    releaseDate: "2025-08-29",
    accent: "amber",
    coverSeed: "third-set",
    description: "Recorded live in a basement bar with no sign on the door. Brushed drums, upright bass, one lamp.",
    tracks: [
      { title: "Third Set", durationSec: 174, genre: "Jazz", mood: "Smoky", plays: 967_210 },
      { title: "No Sign on the Door", durationSec: 148, genre: "Jazz", mood: "Warm", plays: 588_770 },
      { title: "Last Call, Gently", durationSec: 157, genre: "Jazz", mood: "Wistful", plays: 402_350 },
    ],
  },
  {
    title: "Empty Hall Etudes",
    slug: "empty-hall-etudes",
    artistSlug: "cassian-wren",
    kind: "album",
    releaseDate: "2025-07-18",
    accent: "rose",
    coverSeed: "empty-hall",
    description: "Small pieces for prepared piano and string trio, recorded in an empty concert hall at dawn.",
    tracks: [
      { title: "Etude I: Dust", durationSec: 139, genre: "Modern Classical", mood: "Reflective", plays: 422_880 },
      { title: "Etude II: Lamplight", durationSec: 153, genre: "Modern Classical", mood: "Calm", plays: 318_460 },
      { title: "Etude III: Snow", durationSec: 146, genre: "Modern Classical", mood: "Sleepy", plays: 264_120 },
    ],
  },
  {
    title: "Night Ferry",
    slug: "night-ferry",
    artistSlug: "aiko-mori",
    kind: "single",
    releaseDate: "2026-02-20",
    accent: "sage",
    coverSeed: "night-ferry",
    description: "A single eleven-minute crossing, edited down to three.",
    tracks: [
      { title: "Night Ferry", durationSec: 164, genre: "Ambient", mood: "Hypnotic", plays: 1_104_500 },
    ],
  },
  {
    title: "Signal Bloom",
    slug: "signal-bloom",
    artistSlug: "the-quiet-hours",
    kind: "single",
    releaseDate: "2026-03-06",
    accent: "indigo",
    coverSeed: "signal-bloom",
    description: "The first single from the forthcoming record. Guitars through four amps, one take.",
    tracks: [
      { title: "Signal Bloom", durationSec: 147, genre: "Dream Pop", mood: "Hopeful", plays: 1_602_300 },
    ],
  },
];

export type SeedPlaylist = {
  name: string;
  description: string;
  accent: string;
  coverSeed: string;
  trackTitles: string[];
};

export const PLAYLISTS: SeedPlaylist[] = [
  {
    name: "Deep Focus Drift",
    description: "Slow-moving pads and patient pianos for the long hours. No vocals, no sudden moves.",
    accent: "sage",
    coverSeed: "deep-focus-drift",
    trackTitles: ["Low Tide Signal", "Room 1: Concrete", "Etude II: Lamplight", "Harbour Lights, 3am", "Room 3: Distance", "Etude I: Dust"],
  },
  {
    name: "After Hours Amber",
    description: "Warm keys and low light. Best served after the last train.",
    accent: "amber",
    coverSeed: "after-hours-amber",
    trackTitles: ["Amber Interlude", "Third Set", "Slow Freight", "No Sign on the Door", "Kitchen Floor"],
  },
  {
    name: "Rain on Glass",
    description: "For weather that asks you to stay in. Piano, field recordings, and soft static.",
    accent: "indigo",
    coverSeed: "rain-on-glass",
    trackTitles: ["Rain on the Upright", "Open Window", "Blue Hour Static", "Bergen, Late", "Half Asleep"],
  },
  {
    name: "Sunday Slow Morning",
    description: "Coffee, open windows, nowhere to be. Gentle folk and quiet soul.",
    accent: "rose",
    coverSeed: "sunday-slow-morning",
    trackTitles: ["Porch Light", "Two Towns Over", "Small Hours", "Paper Lantern", "Signal Bloom"],
  },
  {
    name: "Nocturne Sessions",
    description: "The house playlist. Everything we play between midnight and four.",
    accent: "sage",
    coverSeed: "nocturne-sessions",
    trackTitles: ["Glass Harbour", "Night Ferry", "Blue Hour Static", "Room 2: Steam", "Paper Lantern", "Etude III: Snow", "Signal Bloom"],
  },
  {
    name: "Edge of Sleep",
    description: "Falling-asleep music that never quite wakes you up.",
    accent: "indigo",
    coverSeed: "edge-of-sleep",
    trackTitles: ["Harbour Lights, 3am", "Etude III: Snow", "Small Hours", "Room 3: Distance", "Open Window"],
  },
];

export const DEMO_USER = {
  name: "Mira Solis",
  email: "mira@nocturne.fm",
  password: "latenight",
  bio: "Night-shift illustrator. Ambience, deep soul, and one very loud jazz record on Sundays.",
  accent: "sage",
};

export const DEMO_PLAYLIST = {
  name: "Night Drive Journal",
  description: "Everything I keep replaying on the way home. Updated whenever the city changes.",
  accent: "amber",
  coverSeed: "night-drive-journal",
  trackTitles: ["Glass Harbour", "Blue Hour Static", "Slow Freight", "Night Ferry", "Third Set", "Accent"],
};

export const DEMO_LIKES = [
  "Glass Harbour",
  "Blue Hour Static",
  "Amber Interlude",
  "Rain on the Upright",
  "Third Set",
  "Signal Bloom",
  "Paper Lantern",
  "Etude II: Lamplight",
];

export const DEMO_SAVED_ALBUMS = ["glass-harbour", "blue-hour-static", "amber-interlude"];
export const DEMO_FOLLOWS = ["aiko-mori", "sable-york", "ember-and-ash"];
