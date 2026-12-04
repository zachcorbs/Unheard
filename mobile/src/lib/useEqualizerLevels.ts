// Live EQ levels for the playing preview.
// Uses real audio data when the phone provides it, otherwise a beat pattern based on the genre's usual tempo.
import { AudioPlayer, useAudioSampleListener } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { bandLevels, bpmForGenre, simulatedLevels } from './spectrum';

const FRAME_MS = 50; // about 20 updates a second
const SMOOTHING = 0.55; // how quickly bars fall back down (0 = instant, 1 = never)

export function useEqualizerLevels(player: AudioPlayer, bars: number, genre: string, playing: boolean, seed: number) {
  const [levels, setLevels] = useState<number[] | null>(null);
  const latest = useRef<number[] | null>(null);
  const lastLiveAt = useRef(0);
  const lastProcessedAt = useRef(0);
  const settings = useRef({ bars });
  settings.current.bars = bars;

  // Real audio: keep only the newest spectrum, processed at most every FRAME_MS.
  useAudioSampleListener(player, (sample) => {
    const now = Date.now();
    if (now - lastProcessedAt.current < FRAME_MS) return;
    lastProcessedAt.current = now;
    const frames = sample.channels[0]?.frames;
    if (!frames || frames.length === 0) return;
    latest.current = bandLevels(frames, settings.current.bars);
    lastLiveAt.current = now;
  });

  useEffect(() => {
    if (!playing) {
      setLevels(null);
      return;
    }
    const started = Date.now();
    const bpm = bpmForGenre(genre);
    let current = new Array(bars).fill(0);
    const timer = setInterval(() => {
      const now = Date.now();
      const live = now - lastLiveAt.current < 500 && latest.current;
      const target = live ? latest.current! : simulatedLevels(bars, (now - started) / 1000, bpm, seed);
      // Rise quickly, fall smoothly, like a real meter.
      if (current.length !== target.length) current = new Array(target.length).fill(0);
      current = target.map((value, i) => (value > current[i] ? value : current[i] * SMOOTHING + value * (1 - SMOOTHING)));
      setLevels(current);
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [playing, bars, genre, seed]);

  return levels;
}
