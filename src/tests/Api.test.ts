import { describe, expect, it, vi } from 'vitest';
import {
  API_DEFAULT_CONFIG,
  cloneLoopPattern,
  createRuntimeApi,
  createSchemas,
  fromQuery,
  installWindowBpm,
  mergeConfig,
  seedDrumLoopPattern,
  toQuery,
  type DrumLoopPattern,
} from '@/core/index';
import type { ApiConfig } from '@/types';

function createConfig(overrides: Partial<ApiConfig> = {}): ApiConfig {
  return {
    ...API_DEFAULT_CONFIG,
    ...overrides,
    soundUrls: { ...API_DEFAULT_CONFIG.soundUrls, ...overrides.soundUrls },
    loopPattern: cloneLoopPattern(overrides.loopPattern ?? API_DEFAULT_CONFIG.loopPattern),
  };
}

describe('browser api loop support', () => {
  const schemas = createSchemas(new Set(['defaults', 'drumkit']));

  it('remaps the existing loop pattern when timing changes without a new pattern', () => {
    const base = createConfig({
      loopMode: true,
      loopPattern: {
        kick: [true, false, false, false],
        hat: [true, true, true, true],
        snare: [false, false, true, false],
        tom: [false, false, false, true],
      },
    });

    const next = mergeConfig(base, { beats: 2 }, schemas);

    expect(next.loopPattern.kick).toEqual([true, false]);
    expect(next.loopPattern.hat).toEqual([true, true]);
    expect(next.loopPattern.snare).toEqual([false, true]);
    expect(next.loopPattern.tom).toEqual([false, true]);
  });

  it('round-trips loop mode and pattern through query params', () => {
    const config = createConfig({
      beats: 4,
      subDivs: 2,
      playSubDivs: true,
      soundUrls: {
        beat: 'https://example.com/beat.mp3',
        user: '/audio/custom-stick.mp3',
        tom: 'https://example.com/tom.wav?take=2&kit=1',
      },
      loopMode: true,
      loopRepeats: 3,
      loopPattern: {
        kick: [true, false, false, false, false, false, true, false],
        hat: [true, true, true, true, true, true, true, true],
        snare: [false, false, false, false, true, false, false, false],
        tom: [false, false, false, true, false, false, false, true],
      },
    });

    const query = toQuery(config);
    expect(query).toContain('loopTom=00010001');
    expect(query).toContain('soundTomUrl=');
    const next = fromQuery(API_DEFAULT_CONFIG, query, schemas);

    expect(next.loopMode).toBe(true);
    expect(next.loopRepeats).toBe(3);
    expect(next.soundUrls).toEqual(config.soundUrls);
    expect(next.loopPattern).toEqual(config.loopPattern);
    expect(next.subDivs).toBe(2);
  });

  it('accepts a tom URL in a query or full link and validates the sound override', () => {
    const query = '?soundTomUrl=https://example.com/tom.wav&loopTom=0010&loopMode=true';
    for (const link of [query, 'https://www.bipium.com/' + query]) {
      const result = fromQuery(API_DEFAULT_CONFIG, link, schemas);
      expect(result.soundUrls.tom).toBe('https://example.com/tom.wav');
      expect(result.loopPattern.tom).toEqual([false, false, true, false]);
    }
    expect(() => fromQuery(API_DEFAULT_CONFIG, '?soundTomUrl=', schemas)).toThrow();
    expect(() => mergeConfig(API_DEFAULT_CONFIG, { soundUrls: { tom: '' } }, schemas)).toThrow();
  });

  it('loads legacy patterns and links without carrying over tom hits', () => {
    const base = createConfig({ loopMode: true });
    base.loopPattern.tom[0] = true;
    const { tom, ...legacy } = base.loopPattern;
    expect(mergeConfig(base, { loopPattern: legacy }, schemas).loopPattern.tom).toEqual(
      Array(4).fill(false),
    );
    const query = '?loopKick=1000&loopHat=1111&loopSnare=0010';
    expect(fromQuery(base, query, schemas).loopPattern.tom).toEqual(Array(4).fill(false));
    expect(() => fromQuery(base, query + '&loopTom=1', schemas)).toThrow(/tom/);
    expect(base.loopPattern.tom).toEqual([true, false, false, false]);
  });

  it('opens the tuner only while stopped, and reports none without one', async () => {
    const controls = {
      getConfig: () => createConfig(),
      applyConfig: () => {},
      startPlayback: () => {},
      stopPlayback: () => {},
      togglePlayback: () => false,
      isPlaying: () => false,
      tap: () => {},
      now: () => 0,
      getSoundPacks: () => ['defaults', 'drumkit'],
    };
    const bare = createRuntimeApi(controls);
    expect(bare.getTunerState()).toMatchObject({ available: false, showing: false });
    await expect(bare.startTuner()).rejects.toThrow('no tuner');

    let playing = true;
    const state = { available: true, showing: true, listening: true } as never;
    const tuner = { start: vi.fn(async () => {}), stop: vi.fn(), getState: () => state };
    const runtime = createRuntimeApi({ ...controls, isPlaying: () => playing, tuner });
    await expect(runtime.startTuner()).rejects.toThrow('metronome is stopped');
    expect(tuner.start).not.toHaveBeenCalled();
    playing = false;
    await expect(runtime.startTuner()).resolves.toBe(state);
    runtime.stopTuner();
    expect(tuner.stop).toHaveBeenCalledOnce();
  });

  it('exposes loop helpers on the runtime api', () => {
    let current = createConfig();

    const runtime = createRuntimeApi({
      getConfig: () => createConfig(current),
      applyConfig: next => {
        current = createConfig(next);
      },
      startPlayback: () => {},
      stopPlayback: () => {},
      togglePlayback: () => false,
      isPlaying: () => false,
      tap: () => {},
      now: () => 0,
      getSoundPacks: () => ['defaults', 'drumkit'],
    });

    runtime.setLoopMode(true);
    expect(runtime.isLoopMode()).toBe(true);
    runtime.setLoopRepeats(2);
    expect(runtime.getLoopRepeats()).toBe(2);
    runtime.setSoundUrls({ beat: 'https://example.com/beat.mp3' });
    expect(runtime.getSoundUrls()).toEqual({ beat: 'https://example.com/beat.mp3' });

    runtime.setSoundUrls({ tom: '/audio/my-tom.wav' });
    expect(runtime.getSoundUrls().tom).toBe('/audio/my-tom.wav');
    expect(runtime.toQuery()).toContain('soundTomUrl=');

    const pattern: DrumLoopPattern = {
      kick: [true, false, false, false],
      hat: [true, true, true, true],
      snare: [false, false, true, false],
      tom: [false, false, false, true],
    };
    runtime.setLoopPattern(pattern);
    expect(runtime.getLoopPattern()).toEqual(pattern);
    expect(runtime.getLoopPattern()).not.toBe(current.loopPattern);

    runtime.resetLoopPattern();
    expect(runtime.getLoopPattern()).toEqual(
      seedDrumLoopPattern({ beats: current.beats, subDivs: 1, swing: 0 }),
    );
  });

  it('clears the active grid without altering controls, then resets every setting and stops', () => {
    let current = createConfig();
    let playing = true;
    const runtime = createRuntimeApi({
      getConfig: () => current,
      applyConfig: next => {
        current = next;
      },
      startPlayback: () => {
        playing = true;
      },
      stopPlayback: () => {
        playing = false;
      },
      togglePlayback: () => playing,
      isPlaying: () => playing,
      tap: () => {},
      now: () => 0,
      getSoundPacks: () => ['defaults', 'drumkit'],
    });
    runtime.setConfig({
      bpm: 137,
      beats: 3,
      subDivs: 2,
      playSubDivs: true,
      swing: 23,
      volume: 67,
      loopMode: true,
      loopRepeats: 9,
      soundUrls: { beat: 'https://example.com/custom.wav' },
    });
    const before = runtime.getConfig();
    const cleared = runtime.clearLoopPattern();
    expect(cleared).toEqual({
      ...before,
      loopPattern: {
        kick: Array(6).fill(false),
        hat: Array(6).fill(false),
        snare: Array(6).fill(false),
        tom: Array(6).fill(false),
      },
    });
    expect(playing).toBe(true);
    cleared.loopPattern.kick[0] = true;
    expect(runtime.getLoopPattern().kick[0]).toBe(false);
    const reset = runtime.resetToDefaults();
    expect(playing).toBe(false);
    expect(reset).toEqual(API_DEFAULT_CONFIG);
    expect(runtime.getConfig()).toEqual(API_DEFAULT_CONFIG);
    reset.soundUrls.beat = 'https://example.com/other.wav';
    expect(runtime.getSoundUrls()).toEqual({});
    runtime.setConfig({ beats: 5, subDivs: 4, playSubDivs: false });
    expect(runtime.clearLoopPattern().loopPattern.kick).toEqual(Array(5).fill(false));
  });

  it('preserves the current volume on reset when requested by classic mode', () => {
    let config = createConfig({ volume: 61, bpm: 137, loopMode: true });
    const runtime = createRuntimeApi({
      preserveVolumeOnReset: true,
      getConfig: () => config,
      applyConfig: next => {
        config = next;
      },
      startPlayback: () => {},
      stopPlayback: () => {},
      togglePlayback: () => false,
      isPlaying: () => false,
      tap: () => {},
      now: () => 0,
      getSoundPacks: () => ['defaults', 'drumkit'],
    });
    expect(runtime.resetToDefaults()).toEqual(createConfig({ volume: 61 }));
    runtime.setConfig({ volume: 22 });
    expect(runtime.resetToDefaults().volume).toBe(22);
    expect(config.volume).toBe(22);
  });

  it('merges runtime methods onto an existing window.bpm namespace and restores it', () => {
    const target = {
      bpm: {
        Visualizer: 'existing-visualizer',
      },
    };

    const runtime = createRuntimeApi({
      getConfig: () => createConfig(),
      applyConfig: () => {},
      startPlayback: () => {},
      stopPlayback: () => {},
      togglePlayback: () => false,
      isPlaying: () => false,
      tap: () => {},
      now: () => 0,
      getSoundPacks: () => ['defaults', 'drumkit'],
    });

    const uninstall = installWindowBpm(runtime, target);

    expect(target.bpm).toMatchObject({
      Visualizer: 'existing-visualizer',
      entrypoint: 'window.bpm',
    });

    uninstall();

    expect(target.bpm).toEqual({
      Visualizer: 'existing-visualizer',
    });
  });
});
