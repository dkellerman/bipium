import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioContext } from 'standardized-audio-context-mock';
import {
  createEmptyDrumLoopPattern,
  Clicker,
  DEFAULT_SOUNDS,
  remapDrumLoopPattern,
  resolveDrumLoopSounds,
  seedDrumLoopPattern,
  type DrumLoopPattern,
  type DrumLoopTiming,
  type FinalSoundSpec,
} from '@/core/index';
import { SOUND_PACKS, buildConfiguredSoundPack, needsSoundReload } from '@/lib/sound-packs';

function createPattern(
  timing: DrumLoopTiming,
  active: Partial<Record<keyof DrumLoopPattern, number[]>>,
): DrumLoopPattern {
  const pattern = createEmptyDrumLoopPattern(timing);

  Object.entries(active).forEach(([lane, steps]) => {
    steps?.forEach(stepIndex => {
      pattern[lane as keyof DrumLoopPattern][stepIndex] = true;
    });
  });

  return pattern;
}

describe('drum loop helpers', () => {
  it('seeds quarter-note loop from the current metronome accents', () => {
    const pattern = seedDrumLoopPattern({ beats: 4, subDivs: 1, swing: 0 });

    expect(pattern.kick).toEqual([true, false, false, false]);
    expect(pattern.snare).toEqual([false, false, true, false]);
    expect(pattern.hat).toEqual([true, true, true, true]);
  });

  it('starts with silent toms and layers a selected tom over the other hits', () => {
    const pattern = seedDrumLoopPattern({ beats: 4, subDivs: 1, swing: 0 });
    expect(pattern.tom).toEqual([false, false, false, false]);
    pattern.tom[2] = true;
    const kit = SOUND_PACKS.drumkit;
    expect(resolveDrumLoopSounds({ beat: 3, subDiv: 1, subDivs: 1 }, pattern, kit)).toEqual([
      kit.half,
      kit.tom,
      kit.beat,
    ]);
  });

  it('uses the custom tom sample for drum loops, leaving normal clicks alone', () => {
    const urls = { tom: '/custom.wav' };
    const kit = buildConfiguredSoundPack('defaults', urls, true);
    expect(kit.tom).toEqual(['/custom.wav', 1, 0.52]);
    expect(kit.half).toEqual(SOUND_PACKS.drumkit.half);
    expect(buildConfiguredSoundPack('defaults', urls).tom).toBeUndefined();
    expect(SOUND_PACKS.drumkit.tom).toEqual(['/audio/tom1.mp3', 1, 0.52]);
  });

  it('seeds subdivided loop with hats on every step', () => {
    const pattern = seedDrumLoopPattern({ beats: 4, subDivs: 2, swing: 0 });

    expect(pattern.kick[0]).toBe(true);
    expect(pattern.snare[4]).toBe(true);
    expect(pattern.hat).toEqual([true, true, true, true, true, true, true, true]);
  });

  it('places the snare on the midpoint downbeat for odd meters', () => {
    const pattern = seedDrumLoopPattern({ beats: 5, subDivs: 1, swing: 0 });

    expect(pattern.snare).toEqual([false, false, false, true, false]);
  });

  it('remaps dirty patterns by nearest bar position and merges collisions', () => {
    const fromTiming = { beats: 4, subDivs: 4, swing: 0 };
    const toTiming = { beats: 4, subDivs: 1, swing: 0 };
    const pattern = createPattern(fromTiming, {
      hat: [1, 2],
      snare: [8],
    });

    const remapped = remapDrumLoopPattern(pattern, fromTiming, toTiming);

    expect(remapped.hat).toEqual([true, false, false, false]);
    expect(remapped.snare).toEqual([false, false, true, false]);
  });

  it('uses louder hats on beats and softer hats between beats', () => {
    const timing = { beats: 4, subDivs: 2, swing: 0 };
    const pattern = createPattern(timing, {
      kick: [0],
      hat: [2, 3],
      snare: [4],
    });

    const beatHatSounds = resolveDrumLoopSounds(
      { beat: 2, subDiv: 1, subDivs: 2 },
      pattern,
      SOUND_PACKS.drumkit,
    );
    const subDivHatSounds = resolveDrumLoopSounds(
      { beat: 2, subDiv: 2, subDivs: 2 },
      pattern,
      SOUND_PACKS.drumkit,
    );
    const kickSounds = resolveDrumLoopSounds(
      { beat: 1, subDiv: 1, subDivs: 2 },
      pattern,
      SOUND_PACKS.drumkit,
    );
    const snareSounds = resolveDrumLoopSounds(
      { beat: 3, subDiv: 1, subDivs: 2 },
      pattern,
      SOUND_PACKS.drumkit,
    );

    expect(beatHatSounds).toEqual([SOUND_PACKS.drumkit.beat]);
    expect(subDivHatSounds).toEqual([SOUND_PACKS.drumkit.subDiv]);
    expect(kickSounds).toEqual([SOUND_PACKS.drumkit.bar]);
    expect(snareSounds).toEqual([SOUND_PACKS.drumkit.half]);
  });
});

describe('Clicker multi-hit scheduling', () => {
  const audioContext = new AudioContext();

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps built-in samples for tempo changes and refreshes sound overrides', () => {
    const kit = { soundPack: 'drumkit', soundUrls: {}, loopMode: true, bpm: 80 };
    const custom = { ...kit, soundUrls: { tom: '/custom.mp3' } };
    const faster = { ...kit, bpm: 120 };
    expect(needsSoundReload(kit, faster)).toBe(false);
    expect(needsSoundReload(kit, { ...kit, loopMode: false })).toBe(true);
    expect(needsSoundReload(kit, custom)).toBe(true);
    expect(needsSoundReload(custom, custom)).toBe(true);
    expect(needsSoundReload(custom, kit)).toBe(true);
  });

  it('plays every resolved hit on a single step', async () => {
    const clicker = new Clicker({
      audioContext: audioContext as any,
      sounds: DEFAULT_SOUNDS,
      resolveScheduledSounds: () => [
        [220, 1, 0.05],
        [440, 0.5, 0.05],
      ],
    });

    await clicker.setSounds(DEFAULT_SOUNDS);
    const playSoundAt = vi.spyOn(clicker, 'playSoundAt');

    const scheduled = clicker.scheduleClickSound({
      bar: 1,
      beat: 1,
      beats: 4,
      subDiv: 1,
      subDivs: 4,
      time: 0,
    });

    expect(playSoundAt).toHaveBeenCalledTimes(2);
    expect(Array.isArray(scheduled)).toBe(true);
    expect(scheduled).toHaveLength(2);
  });

  it('shares overlapping sample loads without sharing slot settings or caching failures', async () => {
    const clicker = new Clicker({ audioContext: audioContext as any });
    const fetcher = vi.fn(async () => new Response(new ArrayBuffer(8)));
    vi.stubGlobal('fetch', fetcher);
    fetcher.mockRejectedValueOnce(new Error('offline'));
    const url = '/custom.mp3';
    await expect(clicker.fetchSounds({ bar: url })).rejects.toThrow('offline');
    const [a, b] = await Promise.all([
      clicker.fetchSounds({ bar: [url, 1, 0.5] }),
      clicker.fetchSounds({ tom: [url, 0.7, 0.25] }),
    ]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(b.tom).toEqual([(a.bar as FinalSoundSpec)[0], 0.7, 0.25]);
    await clicker.fetchSounds({ bar: url });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('keeps the previous sound active while a replacement downloads', async () => {
    const clicker = new Clicker({ audioContext: audioContext as any, sounds: DEFAULT_SOUNDS });
    await clicker.setSounds(DEFAULT_SOUNDS);
    let finish!: (response: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>(resolve => {
            finish = resolve;
          }),
      ),
    );
    const loading = clicker.setSounds({ ...DEFAULT_SOUNDS, bar: '/audio/new.mp3' });
    const play = vi.spyOn(clicker, 'playSoundAt');
    clicker.scheduleClickSound({ bar: 1, beat: 1, beats: 4, subDiv: 1, subDivs: 1, time: 0 });
    expect(play).toHaveBeenCalledOnce();
    finish(new Response(new ArrayBuffer(8)));
    await loading;
  });
  it('keeps the newest sound pack when downloads finish out of order', async () => {
    const clicker = new Clicker({ audioContext: audioContext as any, sounds: DEFAULT_SOUNDS });
    const finish: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>(resolve => {
            finish.push(resolve);
          }),
      ),
    );
    const first = clicker.setSounds({ ...DEFAULT_SOUNDS, name: 'first', bar: '/audio/first.mp3' });
    const second = clicker.setSounds({
      ...DEFAULT_SOUNDS,
      name: 'second',
      bar: '/audio/second.mp3',
    });
    finish[1](new Response(new ArrayBuffer(8)));
    await second;
    finish[0](new Response(new ArrayBuffer(8)));
    await first;
    expect(clicker.sounds.name).toBe('second');
  });
  it('uses the selected playback volume with no voice multiplier', async () => {
    const clicker = new Clicker({
      audioContext: audioContext as any,
      sounds: DEFAULT_SOUNDS,
      volume: 40,
    });
    await clicker.setSounds(DEFAULT_SOUNDS);
    const gain = vi.spyOn(clicker.gainNode.gain, 'setValueAtTime');
    expect(clicker.gainNode.gain.value).toBeCloseTo(0.4);
    for (const time of [0, 1]) {
      clicker.scheduleClickSound({ bar: 1, beat: 1, beats: 4, subDiv: 1, subDivs: 1, time });
      expect(gain).not.toHaveBeenCalled();
      expect(clicker.gainNode.gain.value).toBeCloseTo(0.4);
    }
    expect(clicker.volume).toBe(40);
  });
});
