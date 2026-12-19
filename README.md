# Bipium

A metronome web app. https://bipium.com

## Features

- BPM slider, or type it in (allows fractional beats)
- Play sub-divisions if desired
- Swing!
- Tap tempo
- Tap along, shows feedback for early/late clicks
- Visualization vaguely imitates a piano roll
- Drum loop mode with editable kick / hat / snare / tom steps
- Loop playback can run forever or stop after a chosen number of cycles
- Mobile-first layout
- On desktop (wide window, mouse, no touchscreen) the player is shown at phone width (460px) inside a phone-shaped bezel; `?noframe` turns it off
- Configurable sounds
- Set volume
- Values are stored in the session for stickiness through refreshes
- All parameters configurable via URL, you can copy a link to the clipboard
- Browser runtime API at `window.bpm`, including loop mode and loop pattern controls
- Runtime API can override individual `bar` / `beat` / `half` / `tom` / `subDiv` / `user` sounds by URL

## Tech

- React, Typescript, Tailwind, Shadcn
- PIXI.js for visualizer, to allow GPU rendering
- Metronome implementation inspired by https://github.com/cwilso/metronome
- Vite for app and core distribution builds, deployed as a Cloudflare Worker
- microsecond time syncing via AudioContext

The `src/core` directory contains an app-independent metronome implementation with no library dependencies.

## Development

- `pnpm dev` starts the app and serves `/api/voice` locally.
- `pnpm build` builds the client and server.
- `pnpm test`, `pnpm typecheck`, and `pnpm test:server` check the app, types, and server routes.
