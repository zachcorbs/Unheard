// Turns raw audio samples into bar heights for the EQ graphic.

// A rough tempo per genre, used to animate the EQ when live audio data isn't available.
const GENRE_BPM: Record<string, number> = {
  electronic: 128, house: 124, techno: 130, 'drum and bass': 174, dnb: 174,
  'hip hop': 90, rap: 92, trap: 140, 'r&b': 85, rnb: 85,
  pop: 118, indie: 110, rock: 120, punk: 160, metal: 140,
  folk: 96, acoustic: 92, jazz: 100, soul: 95, classical: 70, ambient: 60, lofi: 80, 'lo-fi': 80,
};

export function bpmForGenre(genre: string): number {
  return GENRE_BPM[genre.trim().toLowerCase()] ?? 110;
}

/**
 * Energy in `bands` log-spaced frequency bands (60 Hz to 12 kHz), each scaled to 0..1.
 * Uses a direct DFT at each band's centre frequency: cheap enough for ~20 bands, ~20 times a second.
 */
export function bandLevels(frames: number[], bands: number, sampleRate = 44100): number[] {
  const n = Math.min(frames.length, 1024);
  if (n < 64) return new Array(bands).fill(0);
  const low = 60;
  const high = Math.min(12000, sampleRate / 2 - 1);
  const levels: number[] = [];
  for (let b = 0; b < bands; b++) {
    const frequency = low * Math.pow(high / low, (b + 0.5) / bands);
    const step = (2 * Math.PI * frequency) / sampleRate;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      // Hann window to reduce leakage between bands.
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
      re += frames[i] * w * Math.cos(step * i);
      im -= frames[i] * w * Math.sin(step * i);
    }
    const magnitude = Math.sqrt(re * re + im * im) / (n / 4);
    // Treble is naturally quieter, so tilt it up a little, then compress to a 0..1 range.
    const tilted = magnitude * (1 + b / bands);
    levels.push(Math.min(1, Math.sqrt(tilted) * 1.4));
  }
  return levels;
}

/** Fake but musical levels: a kick on each beat plus gentle movement, for when live data is missing. */
export function simulatedLevels(bands: number, timeSeconds: number, bpm: number, seed: number): number[] {
  const beat = (timeSeconds * bpm) / 60;
  const phase = beat - Math.floor(beat);
  const kick = Math.exp(-phase * 6); // sharp hit on the beat that decays
  const levels: number[] = [];
  for (let b = 0; b < bands; b++) {
    const position = b / Math.max(1, bands - 1);
    const bassWeight = 1 - position;
    const wobble = 0.5 + 0.5 * Math.sin(timeSeconds * (2.1 + position * 3) + b * 1.7 + seed);
    const shimmer = 0.5 + 0.5 * Math.sin(timeSeconds * (7 + b) + seed * 3);
    levels.push(Math.min(1, 0.12 + kick * bassWeight * 0.75 + wobble * 0.25 + shimmer * position * 0.2));
  }
  return levels;
}
