import { Metronome } from './Metronome.js';
import type { MetronomeOptions } from './Metronome.js';
import type { ClickerOptions } from './Clicker.js';
export declare function createMetronome(mOpts: Partial<MetronomeOptions>, clickerOpts?: Omit<Partial<ClickerOptions>, 'audioContext'>, audioContext?: AudioContext): Metronome;
export { Metronome } from './Metronome.js';
export { Clicker, DEFAULT_SOUNDS } from './Clicker.js';
export { Visualizer } from './Visualizer.js';
export type { MetronomeOptions } from './Metronome.js';
export type { ClickerOptions } from './Clicker.js';
export type { VisualizerOptions } from './Visualizer.js';
export { DRUM_LOOP_LANES } from './types.js';
export type { Click, DrumLoopLane, DrumLoopPattern, DrumLoopTiming, FinalSoundSpec, SoundPack, SoundSpec, } from './types.js';
export * from './api.js';
//# sourceMappingURL=index.d.ts.map