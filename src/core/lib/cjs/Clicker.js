"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Clicker = exports.DEFAULT_SOUNDS = void 0;
/** Fade at the end of each sound, in seconds. */
const FADE = 0.005;
exports.DEFAULT_SOUNDS = {
    name: 'Beeps',
    bar: 880.0,
    beat: 440.0,
    subDiv: 220.0,
    user: 660.0,
};
class Clicker {
    constructor({ audioContext, volume = 100, sounds = exports.DEFAULT_SOUNDS, resolveScheduledSounds, }) {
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
        this.sounds = Object.fromEntries(Object.entries(exports.DEFAULT_SOUNDS).map(([key, value]) => key === 'name' ? [key, value] : [key, [value, 1.0, 0.05]]));
        this.setSounds(sounds);
    }
    setSounds(sounds) {
        return __awaiter(this, void 0, void 0, function* () {
            const request = ++this.soundRequest;
            const loaded = yield this.fetchSounds(sounds);
            if (request === this.soundRequest)
                this.sounds = loaded;
        });
    }
    fetchSounds(sounds) {
        return __awaiter(this, void 0, void 0, function* () {
            const loaded = Object.assign({}, sounds);
            yield Promise.all(Object.entries(sounds).map((_a) => __awaiter(this, [_a], void 0, function* ([key, value]) {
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
                    spec[0] = yield sample;
                }
                loaded[key] = spec;
            })));
            return loaded;
        });
    }
    setVolume(volume) {
        this.volume = volume;
        this.gainNode.gain.setValueAtTime(volume / 100, this.audioContext.currentTime);
    }
    setResolveScheduledSounds(resolveScheduledSounds) {
        this.resolveScheduledSounds = resolveScheduledSounds;
    }
    scheduleClickSound(_a) {
        var _b;
        var { time, subDiv, beat, beats } = _a, click = __rest(_a, ["time", "subDiv", "beat", "beats"]);
        const resolved = (_b = this.resolveScheduledSounds) === null || _b === void 0 ? void 0 : _b.call(this, Object.assign({ time,
            subDiv,
            beat,
            beats }, click), this.sounds);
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
        const nodes = click === null || click === void 0 ? void 0 : click.obj;
        if (!nodes)
            return;
        if (Array.isArray(nodes)) {
            nodes.forEach(node => node.stop(0));
            return;
        }
        nodes.stop(0);
    }
    playSoundAt(sound, time, clickLength, relativeVolume = 1.0) {
        var _a;
        if (((_a = this.audioContext) === null || _a === void 0 ? void 0 : _a.state) === 'suspended')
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
exports.Clicker = Clicker;
function fetchAudioBuffer(audioContext, filepath) {
    return __awaiter(this, void 0, void 0, function* () {
        const response = yield fetch(filepath);
        const arrayBuffer = yield response.arrayBuffer();
        return yield audioContext.decodeAudioData(arrayBuffer);
    });
}
