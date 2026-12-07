import { renderTrackWav } from "@/lib/audio-synth";
import { storage } from "@/lib/storage";

type AudioTrack = {
  id?: string;
  audioKey: string;
  toneSeed: number;
  durationSec: number;
};

const globalForAudio = globalThis as typeof globalThis & {
  __nocturneAudioJobs?: Map<string, Promise<void>>;
};

const jobs = globalForAudio.__nocturneAudioJobs ?? new Map<string, Promise<void>>();
globalForAudio.__nocturneAudioJobs = jobs;

/**
 * Guarantees the audio object exists in storage. Seeded tracks are rendered
 * procedurally on first play; uploaded tracks already exist.
 */
export async function ensureAudioFile(track: AudioTrack): Promise<{ size: number; contentType: string }> {
  const existing = await storage.stat(track.audioKey);
  if (existing) return existing;

  const pending = jobs.get(track.audioKey);
  if (pending) {
    await pending;
    const stat = await storage.stat(track.audioKey);
    if (stat) return stat;
  }

  const job = (async () => {
    const wav = renderTrackWav({
      seed: track.toneSeed || 7,
      durationSec: track.durationSec || 60,
      sampleRate: 16000,
    });
    await storage.save(track.audioKey, wav, "audio/wav");
  })();

  jobs.set(track.audioKey, job);
  try {
    await job;
  } finally {
    jobs.delete(track.audioKey);
  }

  const stat = await storage.stat(track.audioKey);
  if (!stat) throw new Error("Audio could not be prepared");
  return stat;
}
