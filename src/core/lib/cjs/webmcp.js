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
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerBipiumWebMcp = registerBipiumWebMcp;
const EMPTY_INPUT_SCHEMA = {
    type: 'object',
    properties: {},
    additionalProperties: false,
};
function schemaProperty(schema, name) {
    if (!schema || typeof schema !== 'object')
        return {};
    const properties = schema.properties;
    const property = properties === null || properties === void 0 ? void 0 : properties[name];
    return property && typeof property === 'object' ? property : {};
}
function currentState(runtime) {
    return {
        started: runtime.isStarted(),
        config: runtime.getConfig(),
    };
}
function register(context, tool, signal) {
    void context.registerTool(tool, { signal }).catch((error) => {
        if (!signal.aborted)
            console.warn(`Could not register WebMCP tool "${tool.name}".`, error);
    });
}
/** Expose the existing window.bpm runtime through native WebMCP. */
function registerBipiumWebMcp(runtime, context) {
    if (!context)
        return () => { };
    const controller = new AbortController();
    const { signal } = controller;
    register(context, {
        name: 'get_bipium_info',
        title: 'Get Bipium information',
        description: 'Return the full Bipium runtime state, defaults, sound packs, schemas, timing, and discovery links.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        annotations: { readOnlyHint: true },
        execute: () => __awaiter(this, void 0, void 0, function* () {
            return JSON.stringify(Object.assign(Object.assign({ version: runtime.version, entrypoint: runtime.entrypoint, discovery: runtime.discovery, defaults: runtime.defaults }, currentState(runtime)), { loopMode: runtime.isLoopMode(), loopRepeats: runtime.getLoopRepeats(), loopPattern: runtime.getLoopPattern(), soundUrls: runtime.getSoundUrls(), soundPacks: runtime.getSoundPacks(), now: runtime.now(), schemas: runtime.getSchemaJson() }));
        }),
    }, signal);
    register(context, {
        name: 'validate_bipium_config',
        title: 'Validate Bipium configuration',
        description: 'Validate a complete Bipium configuration without applying it.',
        inputSchema: runtime.schemaJson.config,
        annotations: { readOnlyHint: true },
        execute: (input) => __awaiter(this, void 0, void 0, function* () { return JSON.stringify(runtime.validateConfig(input)); }),
    }, signal);
    register(context, {
        name: 'start_metronome',
        title: 'Start Bipium metronome',
        description: 'Apply an optional Bipium configuration and start visible metronome or drum-loop playback.',
        inputSchema: runtime.schemaJson.configPatch,
        execute: (input) => __awaiter(this, void 0, void 0, function* () {
            if (Object.keys(input).length > 0)
                runtime.setConfig(input);
            const config = runtime.start();
            return JSON.stringify({ status: 'playing', config });
        }),
    }, signal);
    register(context, {
        name: 'stop_metronome',
        title: 'Stop Bipium metronome',
        description: 'Stop the active Bipium metronome or drum loop.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () {
            runtime.stop();
            return JSON.stringify({ status: 'stopped' });
        }),
    }, signal);
    register(context, {
        name: 'toggle_metronome',
        title: 'Toggle Bipium metronome',
        description: 'Toggle Bipium playback and return the new playing state.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify({ started: runtime.toggle() }); }),
    }, signal);
    register(context, {
        name: 'set_metronome_config',
        title: 'Set Bipium configuration',
        description: 'Apply a partial Bipium metronome or drum-loop configuration without changing playback state.',
        inputSchema: runtime.schemaJson.configPatch,
        execute: (input) => __awaiter(this, void 0, void 0, function* () { return JSON.stringify({ config: runtime.setConfig(input) }); }),
    }, signal);
    register(context, {
        name: 'set_bipium_loop_mode',
        title: 'Set Bipium loop mode',
        description: 'Enable or disable Bipium drum-loop mode.',
        inputSchema: {
            type: 'object',
            properties: { enabled: { type: 'boolean' } },
            required: ['enabled'],
            additionalProperties: false,
        },
        execute: (_a) => __awaiter(this, [_a], void 0, function* ({ enabled }) { return JSON.stringify({ config: runtime.setLoopMode(enabled) }); }),
    }, signal);
    register(context, {
        name: 'set_bipium_loop_repeats',
        title: 'Set Bipium loop repeats',
        description: 'Set how many drum-loop bars Bipium plays; zero repeats forever.',
        inputSchema: {
            type: 'object',
            properties: { repeats: schemaProperty(runtime.schemaJson.configPatch, 'loopRepeats') },
            required: ['repeats'],
            additionalProperties: false,
        },
        execute: (_a) => __awaiter(this, [_a], void 0, function* ({ repeats }) { return JSON.stringify({ config: runtime.setLoopRepeats(repeats) }); }),
    }, signal);
    register(context, {
        name: 'set_bipium_sound_urls',
        title: 'Set Bipium sound URLs',
        description: 'Override individual click, subdivision, and drum sounds, including the tom.',
        inputSchema: {
            type: 'object',
            properties: { soundUrls: schemaProperty(runtime.schemaJson.configPatch, 'soundUrls') },
            required: ['soundUrls'],
            additionalProperties: false,
        },
        execute: (_a) => __awaiter(this, [_a], void 0, function* ({ soundUrls }) { return JSON.stringify({ config: runtime.setSoundUrls(soundUrls) }); }),
    }, signal);
    register(context, {
        name: 'set_bipium_loop_pattern',
        title: 'Set Bipium loop pattern',
        description: 'Replace the kick, hat, snare, and tom step arrays used by Bipium drum-loop mode.',
        inputSchema: {
            type: 'object',
            properties: { pattern: schemaProperty(runtime.schemaJson.configPatch, 'loopPattern') },
            required: ['pattern'],
            additionalProperties: false,
        },
        execute: (_a) => __awaiter(this, [_a], void 0, function* ({ pattern }) { return JSON.stringify({ config: runtime.setLoopPattern(pattern) }); }),
    }, signal);
    register(context, {
        name: 'reset_bipium_loop_pattern',
        title: 'Reset Bipium loop pattern',
        description: 'Reset the Bipium drum pattern for the current timing configuration.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify({ config: runtime.resetLoopPattern() }); }),
    }, signal);
    const querySchema = {
        type: 'object',
        properties: { query: { type: 'string', description: 'A Bipium URL query string.' } },
        additionalProperties: false,
    };
    register(context, {
        name: 'clear_bipium_loop_pattern',
        title: 'Clear Bipium drum grid',
        description: 'Remove every kick, hat, snare, and tom hit while preserving timing, mode, and playback state.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify({ config: runtime.clearLoopPattern() }); }),
    }, signal);
    register(context, {
        name: 'reset_bipium_to_defaults',
        title: 'Reset Bipium to defaults',
        description: 'Stop playback and restore all default settings, sounds, and the default pattern. Remove custom sound URLs.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify({ status: 'stopped', config: runtime.resetToDefaults() }); }),
    }, signal);
    register(context, {
        name: 'parse_bipium_query',
        title: 'Parse Bipium query',
        description: 'Parse a Bipium URL query into a configuration without applying it.',
        inputSchema: querySchema,
        annotations: { readOnlyHint: true },
        execute: (_a) => __awaiter(this, [_a], void 0, function* ({ query }) { return JSON.stringify({ config: runtime.fromQuery(query) }); }),
    }, signal);
    register(context, {
        name: 'create_bipium_query',
        title: 'Create Bipium query',
        description: 'Create a shareable Bipium URL query from an optional partial configuration.',
        inputSchema: {
            type: 'object',
            properties: { config: runtime.schemaJson.configPatch },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        execute: (_a) => __awaiter(this, [_a], void 0, function* ({ config }) { return JSON.stringify({ query: runtime.toQuery(config) }); }),
    }, signal);
    register(context, {
        name: 'apply_bipium_query',
        title: 'Apply Bipium query',
        description: 'Parse and apply a Bipium URL query to the visible metronome or drum loop.',
        inputSchema: querySchema,
        execute: (_a) => __awaiter(this, [_a], void 0, function* ({ query }) { return JSON.stringify({ config: runtime.applyQuery(query) }); }),
    }, signal);
    register(context, {
        name: 'tap_bipium',
        title: 'Tap Bipium',
        description: "Trigger Bipium's user click sound once.",
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () {
            runtime.tap();
            return JSON.stringify({ status: 'tapped' });
        }),
    }, signal);
    register(context, {
        name: 'get_metronome_state',
        title: 'Get Bipium state',
        description: 'Return whether Bipium is playing and its current metronome or drum-loop configuration.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        annotations: { readOnlyHint: true },
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify(currentState(runtime)); }),
    }, signal);
    register(context, {
        name: 'start_tuner',
        title: 'Start Bipium guitar tuner',
        description: "Show the guitar tuner and listen with the user's microphone (the browser may ask for permission). Only while the metronome is stopped. Then read it with get_tuner_state while the user plucks or strums open strings.",
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify(yield runtime.startTuner()); }),
    }, signal);
    register(context, {
        name: 'stop_tuner',
        title: 'Stop Bipium guitar tuner',
        description: 'Close the guitar tuner and stop its microphone.',
        inputSchema: EMPTY_INPUT_SCHEMA,
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify(runtime.stopTuner()); }),
    }, signal);
    register(context, {
        name: 'get_tuner_state',
        title: 'Get Bipium tuner state',
        description: "Return the guitar tuner's reading: the tuning, the whole guitar against A440, and each open string's cents against the guitar's own reference (low string first), with which strings are ringing now.",
        inputSchema: EMPTY_INPUT_SCHEMA,
        annotations: { readOnlyHint: true },
        execute: () => __awaiter(this, void 0, void 0, function* () { return JSON.stringify(runtime.getTunerState()); }),
    }, signal);
    return () => controller.abort();
}
