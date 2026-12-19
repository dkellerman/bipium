import type { AudioContext as PlayerAudioContext } from 'standardized-audio-context';
import { API_SOUND_SLOTS, Clicker, DEFAULT_SOUNDS } from '@/core/index';
import type { ApiConfig, ApiSoundUrls, SoundPack } from '@/core/index';

export const SOUND_PACKS: Record<string, SoundPack> = {
  defaults: {
    ...DEFAULT_SOUNDS,
    user: ['/audio/stick.mp3', 1.0, 0.25],
  },
  drumkit: {
    name: 'Drum Kit',
    bar: ['/audio/kick1.mp3', 1.0, 0.5],
    beat: ['/audio/hihat1.mp3', 1.0, 0.25],
    half: ['/audio/snare1.mp3', 1.0, 0.25],
    tom: ['/audio/tom1.mp3', 1.0, 0.52],
    subDiv: ['/audio/hihat2.mp3', 0.7, 0.15],
    user: ['/audio/stick.mp3', 1.0, 0.25],
  },
};

export function buildConfiguredSoundPack(
  soundPackKey: string,
  soundUrls: ApiSoundUrls = {},
  forceDrumkit = false,
) {
  const baseKey = forceDrumkit ? 'drumkit' : soundPackKey;
  const basePack = SOUND_PACKS[baseKey] ?? SOUND_PACKS.defaults;
  const nextPack: SoundPack = {};

  Object.entries(basePack).forEach(([key, value]) => {
    nextPack[key] = Array.isArray(value) ? [...value] : value;
  });

  API_SOUND_SLOTS.forEach(slot => {
    const url = soundUrls[slot];
    if (!url) return;

    const current = nextPack[slot];
    if (Array.isArray(current)) {
      nextPack[slot] = [url, current[1], current[2]];
      return;
    }

    nextPack[slot] = [url, 1.0, 0.05];
  });

  if (!forceDrumkit) delete nextPack.tom;
  return nextPack;
}

type PlayerSounds = Pick<ApiConfig, 'soundPack' | 'soundUrls' | 'loopMode'>;

export function createPlayerClicker(
  audioContext: PlayerAudioContext,
  { volume, soundPack, soundUrls, loopMode }: PlayerSounds & Pick<ApiConfig, 'volume'>,
) {
  return new Clicker({
    audioContext: audioContext as unknown as AudioContext,
    volume,
    sounds: buildConfiguredSoundPack(soundPack, soundUrls, loopMode),
  });
}

// Tempo and pattern edits don't change built-in samples. Custom URLs may serve
// new audio even at the same address.
export function needsSoundReload(previous: PlayerSounds, next: PlayerSounds) {
  return (
    previous.soundPack !== next.soundPack ||
    previous.loopMode !== next.loopMode ||
    Object.keys(previous.soundUrls).length > 0 ||
    Object.keys(next.soundUrls).length > 0
  );
}
