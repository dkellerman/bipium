import { Metronome } from './Metronome.js';
import { Clicker } from './Clicker.js';
import type { MetronomeOptions } from './Metronome.js';
import type { ClickerOptions } from './Clicker.js';

// utility method for creating a default metronome/clicker setup
export function createMetronome(
  mOpts: Partial<MetronomeOptions>,
  clickerOpts: Omit<Partial<ClickerOptions>, 'audioContext'> = {},
  audioContext = new AudioContext(),
) {
  const clicker = new Clicker({ audioContext, ...clickerOpts });
  return new Metronome({
    timerFn: () => audioContext.currentTime,
    clicker,
    ...mOpts,
  });
}

export { Metronome } from './Metronome.js';
export { Clicker, DEFAULT_SOUNDS } from './Clicker.js';
export { Visualizer } from './Visualizer.js';
export type { MetronomeOptions } from './Metronome.js';
export type { ClickerOptions } from './Clicker.js';
export type { VisualizerOptions } from './Visualizer.js';
export { DRUM_LOOP_LANES } from './types.js';
export type {
  Click,
  DrumLoopLane,
  DrumLoopPattern,
  DrumLoopTiming,
  FinalSoundSpec,
  SoundPack,
  SoundSpec,
} from './types.js';
export * from './api.js';
