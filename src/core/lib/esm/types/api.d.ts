/// <reference types="webmcp-types" preserve="true" />
import { z } from 'zod';
import { type Click, type DrumLoopPattern, type DrumLoopTiming, type FinalSoundSpec, type SoundPack } from './types.js';
export declare const API_VERSION = 1;
export declare const BIPIUM_API_VERSION = 1;
export declare const API_DISCOVERY: {
    readonly ui: "/apidocs";
    readonly markdown: "/api.md";
    readonly llms: "/llms.txt";
    readonly agents: "/agents.txt";
};
export declare const BIPIUM_API_DISCOVERY: {
    readonly ui: "/apidocs";
    readonly markdown: "/api.md";
    readonly llms: "/llms.txt";
    readonly agents: "/agents.txt";
};
export type ApiSoundSlot = keyof typeof SOUND_URL_QUERY_KEYS;
export type ApiSoundUrls = Partial<Record<ApiSoundSlot, string>>;
export interface ApiConfig {
    bpm: number;
    beats: number;
    subDivs: number;
    playSubDivs: boolean;
    swing: number;
    soundPack: string;
    volume: number;
    loopMode: boolean;
    loopRepeats: number;
    soundUrls: ApiSoundUrls;
    loopPattern: DrumLoopPattern;
}
export type DrumLoopInput = Omit<DrumLoopPattern, 'tom'> & {
    tom?: boolean[];
};
export type ApiConfigPatch = Partial<Omit<ApiConfig, 'loopPattern'>> & {
    loopPattern?: DrumLoopInput;
};
export interface ApiSchemaJson {
    config: unknown;
    configPatch: unknown;
}
export type ValidationResult = {
    ok: true;
    value: ApiConfig;
} | {
    ok: false;
    error: string;
};
/** One open string on the tuner, low string first. */
export interface ApiTunerString {
    note: string;
    octave: number;
    /** Against the guitar's own reference (or A440 until three strings are heard). */
    cents: number | null;
    ringing: boolean;
}
/** What the guitar tuner shows, or showed last. */
export interface ApiTunerState {
    /** Whether this player has a tuner (the standalone core library doesn't). */
    available: boolean;
    showing: boolean;
    /** Whether the mic is listening for strings. */
    listening: boolean;
    tuning: string | null;
    /** False while the tuning is a guess from single strings. */
    tuningConfirmed: boolean;
    /** The guitar's reference against A440, once three strings are heard. */
    wholeGuitarCents: number | null;
    strings: ApiTunerString[];
}
export interface RuntimeApi {
    version: number;
    entrypoint: 'window.bpm';
    discovery: {
        ui: string;
        markdown: string;
        llms: string;
        agents: string;
    };
    defaults: ApiConfig;
    schemas: {
        config: unknown;
        configPatch: unknown;
    };
    schemaJson: ApiSchemaJson;
    getSchemaJson(): ApiSchemaJson;
    start(bpm?: number, beats?: number, subDivs?: number, swing?: number, soundPack?: string, volume?: number): ApiConfig;
    stop(): void;
    toggle(): boolean;
    isStarted(): boolean;
    isLoopMode(): boolean;
    getLoopRepeats(): number;
    getSoundUrls(): ApiSoundUrls;
    getConfig(): ApiConfig;
    setConfig(partial: ApiConfigPatch): ApiConfig;
    getLoopPattern(): DrumLoopPattern;
    setLoopMode(enabled: boolean): ApiConfig;
    setLoopRepeats(repeats: number): ApiConfig;
    setSoundUrls(soundUrls: ApiSoundUrls): ApiConfig;
    setLoopPattern(pattern: DrumLoopInput): ApiConfig;
    resetLoopPattern(): ApiConfig;
    clearLoopPattern(): ApiConfig;
    resetToDefaults(): ApiConfig;
    validateConfig(input: unknown): ValidationResult;
    fromQuery(query?: string): ApiConfig;
    toQuery(config?: ApiConfigPatch): string;
    applyQuery(query?: string): ApiConfig;
    tap(): void;
    getSoundPacks(): string[];
    now(): number;
    /** Show the guitar tuner and listen with the mic; only while the metronome is stopped. */
    startTuner(): Promise<ApiTunerState>;
    stopTuner(): ApiTunerState;
    getTunerState(): ApiTunerState;
}
export type BipiumApiConfig = ApiConfig;
export type BipiumApiSchemaJson = ApiSchemaJson;
export type BipiumValidationResult = ValidationResult;
export type BipiumRuntimeApi = RuntimeApi;
export declare function createEmptyDrumLoopPattern(timing: DrumLoopTiming): DrumLoopPattern;
export type DrumLoopPositions = {
    [K in keyof DrumLoopInput]: number[];
};
/** Fit exact musical positions without rounding hits or consulting an interpreter. */
export declare function fitDrumLoopGrid(config: Pick<ApiConfig, 'beats' | 'subDivs' | 'playSubDivs'>, positions: DrumLoopPositions): Pick<ApiConfig, 'subDivs' | 'playSubDivs' | 'loopPattern'>;
export declare function seedDrumLoopPattern(timing: DrumLoopTiming): DrumLoopPattern;
export declare function remapDrumLoopPattern(pattern: DrumLoopInput, fromTiming: DrumLoopTiming, toTiming: DrumLoopTiming): DrumLoopPattern;
export declare function resolveDrumLoopSounds(click: Pick<Click, 'beat' | 'subDiv' | 'subDivs'>, pattern: DrumLoopInput, sounds: SoundPack): FinalSoundSpec[];
export declare function getLoopTiming(config: Pick<ApiConfig, 'beats' | 'subDivs' | 'playSubDivs' | 'swing'>): {
    beats: number;
    subDivs: number;
    swing: number;
};
export declare function cloneLoopPattern(pattern: DrumLoopPattern): DrumLoopPattern;
export declare const API_DEFAULT_CONFIG: ApiConfig;
export declare const BIPIUM_API_DEFAULT_CONFIG: ApiConfig;
declare const SOUND_URL_QUERY_KEYS: {
    readonly bar: "soundBarUrl";
    readonly beat: "soundBeatUrl";
    readonly half: "soundHalfUrl";
    readonly tom: "soundTomUrl";
    readonly subDiv: "soundSubDivUrl";
    readonly user: "soundUserUrl";
};
export declare const API_SOUND_SLOTS: ApiSoundSlot[];
export declare function createSchemas(knownSoundPacks: Set<string>): {
    config: z.ZodObject<{
        bpm: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>;
        beats: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>;
        subDivs: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>;
        playSubDivs: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodBoolean>;
        swing: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>;
        soundPack: z.ZodString;
        volume: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>;
        soundUrls: z.ZodObject<{
            bar: z.ZodOptional<z.ZodString>;
            beat: z.ZodOptional<z.ZodString>;
            half: z.ZodOptional<z.ZodString>;
            tom: z.ZodOptional<z.ZodString>;
            subDiv: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        loopMode: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodBoolean>;
        loopRepeats: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>;
        loopPattern: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodObject<{
            kick: z.ZodArray<z.ZodBoolean>;
            hat: z.ZodArray<z.ZodBoolean>;
            snare: z.ZodArray<z.ZodBoolean>;
            tom: z.ZodArray<z.ZodBoolean>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    configPatch: z.ZodObject<{
        bpm: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>>;
        beats: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>>;
        subDivs: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>>;
        playSubDivs: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodBoolean>>;
        swing: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>>;
        soundPack: z.ZodOptional<z.ZodString>;
        volume: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>>;
        soundUrls: z.ZodOptional<z.ZodObject<{
            bar: z.ZodOptional<z.ZodString>;
            beat: z.ZodOptional<z.ZodString>;
            half: z.ZodOptional<z.ZodString>;
            tom: z.ZodOptional<z.ZodString>;
            subDiv: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        loopMode: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodBoolean>>;
        loopRepeats: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodNumber>>;
        loopPattern: z.ZodOptional<z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodObject<{
            kick: z.ZodArray<z.ZodBoolean>;
            hat: z.ZodArray<z.ZodBoolean>;
            snare: z.ZodArray<z.ZodBoolean>;
            tom: z.ZodArray<z.ZodBoolean>;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
    schemaJson: ApiSchemaJson;
};
export declare const createBipiumSchemas: typeof createSchemas;
export declare function mergeConfig(base: ApiConfig, patchInput: unknown, schemas: ReturnType<typeof createSchemas>): ApiConfig;
export declare function validateConfig(base: ApiConfig, input: unknown, schemas: ReturnType<typeof createSchemas>): ValidationResult;
export declare function fromQuery(base: ApiConfig, query: string | undefined, schemas: ReturnType<typeof createSchemas>): ApiConfig;
export declare function toQuery(config: ApiConfig): string;
export interface RuntimeControls {
    preserveVolumeOnReset?: boolean;
    getConfig: () => ApiConfig;
    applyConfig: (config: ApiConfig) => void;
    startPlayback: () => void;
    stopPlayback: () => void;
    togglePlayback: () => boolean;
    isPlaying: () => boolean;
    tap: () => void;
    now: () => number;
    getSoundPacks: () => string[];
    /** The page's guitar tuner, if it has one. */
    tuner?: {
        start: () => Promise<void>;
        stop: () => void;
        getState: () => ApiTunerState;
    };
}
export type BipiumRuntimeControls = RuntimeControls;
export declare function createRuntimeApi(controls: RuntimeControls): RuntimeApi;
export declare const createBipiumRuntimeApi: typeof createRuntimeApi;
type RuntimeNamespaceTarget = {
    bpm?: Record<string, unknown>;
};
export declare function installWindowBpm(runtime: RuntimeApi, target?: RuntimeNamespaceTarget, modelContext?: Pick<WebMCP.ModelContext, 'registerTool'> | undefined): () => void;
export {};
//# sourceMappingURL=api.d.ts.map