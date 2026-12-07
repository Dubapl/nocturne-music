/** Deterministic waveform peaks shared by the progress bar and visualizer. */
export function waveformPeaks(seed: number, points = 84): number[] {
  let state = (seed || 7) * 2654435761;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const peaks: number[] = [];
  let value = 0.42;
  for (let i = 0; i < points; i += 1) {
    value = Math.min(0.98, Math.max(0.16, value + (random() - 0.5) * 0.32));
    const shape = 0.58 + 0.42 * Math.sin((i / points) * Math.PI * 2.7 + (seed % 11) * 0.4);
    peaks.push(Number((value * shape).toFixed(3)));
  }
  return peaks;
}
