/**
 * Procedural audio generator.
 *
 * The seed step uses this to render real, playable WAV files (ambient pads,
 * sub bass, plucked arpeggios, tape noise) so range-streaming can be verified
 * with zero external media. It is also the fallback renderer at stream time if
 * a storage file is missing.
 */

export type RenderOptions = {
  seed: number;
  durationSec: number;
  sampleRate?: number;
};

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SCALES: number[][] = [
  [0, 3, 5, 7, 10], // minor pentatonic
  [0, 2, 4, 7, 9], // major pentatonic
  [0, 2, 3, 7, 8], // kumoi-ish
  [0, 1, 5, 7, 8], // hirajoshi-ish
];

const PROGRESSIONS: number[][] = [
  [0, -3, -5, -7],
  [0, 5, -2, 3],
  [0, -5, -7, -3],
  [0, 3, -4, -5],
];

const noteHz = (semitonesFromA4: number) => 440 * Math.pow(2, semitonesFromA4 / 12);

export function renderTrackWav({ seed, durationSec, sampleRate = 22050 }: RenderOptions): Buffer {
  const rand = mulberry32(seed * 2654435761);
  const totalSamples = Math.floor(durationSec * sampleRate);
  const samples = new Float32Array(totalSamples);

  const scale = SCALES[Math.floor(rand() * SCALES.length)];
  const progression = PROGRESSIONS[Math.floor(rand() * PROGRESSIONS.length)];
  const rootOffset = -12 + Math.floor(rand() * 7); // A2..E3 neighbourhood
  const chordLength = durationSec / progression.length;
  const arpRate = 0.32 + rand() * 0.22; // seconds between plucks
  const arpPattern = [0, 2, 4, 2, 3, 1, 4, 0];
  const noiseAmount = 0.006 + rand() * 0.012;
  const delaySec = 0.28 + rand() * 0.16;

  // Pre-compute arpeggio note events and render them once into their own buffer
  // (much cheaper than scanning every event for every sample).
  const arpBuf = new Float32Array(totalSamples);
  for (let noteStart = 0.6; noteStart < durationSec - 0.8; noteStart += arpRate) {
    const octave = rand() < 0.28 ? 24 : rand() < 0.55 ? 12 : 0;
    const degree = scale[arpPattern[Math.floor(rand() * arpPattern.length)] % scale.length];
    const chord = progression[Math.min(Math.floor(noteStart / chordLength), progression.length - 1)];
    const freq = noteHz(rootOffset + octave + chord + degree);
    const amp = 0.06 + rand() * 0.05;
    const decay = 2.2 + rand() * 2.4;
    const startSample = Math.floor(noteStart * sampleRate);
    const noteSamples = Math.min(
      Math.floor(2.4 * sampleRate),
      totalSamples - startSample,
    );
    for (let n = 0; n < noteSamples; n += 1) {
      const age = n / sampleRate;
      const shaped = amp * Math.exp(-age * decay) * Math.min(1, age / 0.008);
      arpBuf[startSample + n] +=
        Math.sin(2 * Math.PI * freq * age) * shaped +
        Math.sin(2 * Math.PI * freq * 2 * age) * shaped * 0.22;
    }
  }

  const fade = 1.6;
  let noiseState = 0;

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;

    // Chord pads — three voices with gentle detune and slow shimmer.
    const chordIndex = Math.min(Math.floor(t / chordLength), progression.length - 1);
    const chordRoot = rootOffset + progression[chordIndex];
    const localT = t - chordIndex * chordLength;
    const envelope =
      Math.min(1, localT / 1.8) * Math.min(1, Math.max(0, (chordLength - localT) / 1.4));
    const lfo = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.07 * t + seed);
    const padVoices = [0, 3, 7, 10];
    let pad = 0;
    for (let v = 0; v < padVoices.length; v += 1) {
      const freq = noteHz(chordRoot + padVoices[v]) * (1 + 0.0015 * Math.sin(t * 0.6 + v));
      const phase = 2 * Math.PI * freq * t;
      pad += Math.sin(phase) * (0.055 / (1 + v * 0.4));
      pad += Math.sin(phase * 2) * 0.012;
    }
    pad *= envelope * lfo;

    // Sub bass pulse on each chord change.
    const bassFreq = noteHz(chordRoot - 12);
    const bassEnv = Math.exp(-((localT % 2) * 1.4));
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * 0.11 * bassEnv * envelope;

    // Plucked arpeggio, pre-rendered above.
    const arp = arpBuf[i];

    // Tape noise / air.
    const white = rand() * 2 - 1;
    noiseState = noiseState * 0.965 + white * 0.035;
    const air = noiseState * noiseAmount * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.11 * t));

    // Simple feedback delay on the arpeggio.
    const delaySamples = Math.floor(delaySec * sampleRate);
    const delayed = i > delaySamples ? samples[i - delaySamples] * 0.22 : 0;

    const fadeIn = Math.min(1, t / fade);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / fade));
    samples[i] = Math.tanh((pad + bass + arp + air + delayed) * fadeIn * fadeOut * 1.15);
  }

  return encodeWav(samples, sampleRate);
}

function encodeWav(samples: Float32Array, sampleRate: number): Buffer {
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0, "ascii");
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8, "ascii");
  buffer.write("fmt ", 12, "ascii");
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * bytesPerSample, 28);
  buffer.writeUInt16LE(bytesPerSample, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36, "ascii");
  buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * bytesPerSample);
  }
  return buffer;
}

/** Deterministic 96-point waveform used by the seek bar visual. */
export function waveformPeaks(seed: number, points = 96): number[] {
  const rand = mulberry32(seed * 7919 + 13);
  const peaks: number[] = [];
  let value = 0.45;
  for (let i = 0; i < points; i += 1) {
    value = Math.min(0.98, Math.max(0.16, value + (rand() - 0.5) * 0.34));
    const shape = 0.55 + 0.45 * Math.sin((i / points) * Math.PI * 3.2 + seed * 0.13);
    peaks.push(Number((value * shape).toFixed(3)));
  }
  return peaks;
}
