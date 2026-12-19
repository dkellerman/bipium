/** Fade at the end of each sound, in seconds. */
const FADE = 0.005;
export const DEFAULT_SOUNDS = {
    name: 'Beeps',
    bar: 880.0,
    beat: 440.0,
    subDiv: 220.0,
    user: 660.0,
};
export class Clicker {
    constructor({ audioContext, volume = 100, sounds = DEFAULT_SOUNDS, resolveScheduledSounds, }) {
        this.sounds = {};
        this.soundRequest = 0;
        this.pendingSamples = new Map();
        this.audioContext = audioContext;
        this.volume = volume;
        // The master volume. Each sound has its own gain (see playSoundAt), so sounds never
        // change a level another sound is still ringing through.
        this.gainNode = this.audioContext.createGain();
        this.gainNode.gain.value = volume / 100;
        this.gainNode.connect(this.audioContext.destination);
        this.resolveScheduledSounds = resolveScheduledSounds;
        // Numeric fallback clicks are available immediately, even while samples load.
        this.sounds = Object.fromEntries(Object.entries(DEFAULT_SOUNDS).map(([key, value]) => key === 'name' ? [key, value] : [key, [value, 1.0, 0.05]]));
        this.setSounds(sounds);
    }
    async setSounds(sounds) {
        const request = ++this.soundRequest;
        const loaded = await this.fetchSounds(sounds);
        if (request === this.soundRequest)
            this.sounds = loaded;
    }
    async fetchSounds(sounds) {
        const loaded = { ...sounds };
        await Promise.all(Object.entries(sounds).map(async ([key, value]) => {
            if (key === 'name')
                return;
            const spec = Array.isArray(value) ? [...value] : [value, 1, 0.05];
            const url = spec[0];
            if (typeof url === 'string') {
                // Only share concurrent loads. A later request can retry or refresh a custom URL.
                let sample = this.pendingSamples.get(url);
                if (!sample) {
                    sample = fetchAudioBuffer(this.audioContext, url).finally(() => {
                        this.pendingSamples.delete(url);
                    });
                    this.pendingSamples.set(url, sample);
                }
                spec[0] = await sample;
            }
            loaded[key] = spec;
        }));
        return loaded;
    }
    setVolume(volume) {
        this.volume = volume;
        this.gainNode.gain.setValueAtTime(volume / 100, this.audioContext.currentTime);
    }
    setResolveScheduledSounds(resolveScheduledSounds) {
        this.resolveScheduledSounds = resolveScheduledSounds;
    }
    scheduleClickSound({ time, subDiv, beat, beats, ...click }) {
        const resolved = this.resolveScheduledSounds?.({
            time,
            subDiv,
            beat,
            beats,
            ...click,
        }, this.sounds);
        if (resolved) {
            return resolved.map(([soundObj, relativeVolume, clickLength]) => this.playSoundAt(soundObj, time, clickLength, relativeVolume));
        }
        let sound;
        const sounds = this.sounds;
        if (beat === 1 && subDiv === 1) {
            sound = sounds.bar || sounds.beat;
        }
        else if (beat === Math.ceil(beats / 2) + 1 && subDiv === 1) {
            sound = sounds.half || sounds.beat;
        }
        else if (beat > 1 && subDiv === 1) {
            sound = sounds.beat;
        }
        else {
            sound = sounds.subDiv || sounds.beat;
        }
        const [soundObj, relativeVolume, clickLength] = sound;
        return this.playSoundAt(soundObj, time, clickLength, relativeVolume);
    }
    removeClickSound(click) {
        const nodes = click?.obj;
        if (!nodes)
            return;
        if (Array.isArray(nodes)) {
            nodes.forEach(node => node.stop(0));
            return;
        }
        nodes.stop(0);
    }
    playSoundAt(sound, time, clickLength, relativeVolume = 1.0) {
        if (this.audioContext?.state === 'suspended')
            this.audioContext.resume();
        // Its own level, faded out over the last few ms instead of cut off mid-waveform:
        // either would be heard as a click.
        const start = Math.max(time, this.audioContext.currentTime);
        const end = start + clickLength;
        const level = this.audioContext.createGain();
        level.gain.setValueAtTime(relativeVolume, start);
        level.gain.setValueAtTime(relativeVolume, Math.max(start, end - FADE));
        level.gain.linearRampToValueAtTime(0, end);
        level.connect(this.gainNode);
        let audioNode;
        if (typeof sound === 'number') {
            // freq
            audioNode = this.audioContext.createOscillator();
            audioNode.connect(level);
            audioNode.frequency.value = sound;
            audioNode.start(start);
            audioNode.stop(end);
        }
        else {
            // buffer
            audioNode = this.audioContext.createBufferSource();
            try {
                audioNode.buffer = sound;
            }
            catch (e) {
                console.error(e);
            }
            audioNode.connect(level);
            audioNode.start(start, 0, clickLength);
        }
        audioNode.onended = () => level.disconnect();
        return audioNode;
    }
    click(t = 0) {
        const [soundObj, vol, length] = this.sounds.user;
        return this.playSoundAt(soundObj, t, length, vol);
    }
}
async function fetchAudioBuffer(audioContext, filepath) {
    const response = await fetch(filepath);
    const arrayBuffer = await response.arrayBuffer();
    return await audioContext.decodeAudioData(arrayBuffer);
}
