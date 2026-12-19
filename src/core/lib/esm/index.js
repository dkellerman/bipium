import { Metronome } from './Metronome.js';
import { Clicker } from './Clicker.js';
// utility method for creating a default metronome/clicker setup
export function createMetronome(mOpts, clickerOpts = {}, audioContext = new AudioContext()) {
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
export { DRUM_LOOP_LANES } from './types.js';
export * from './api.js';
