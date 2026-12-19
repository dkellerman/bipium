# Bipium core

Drum patterns have four boolean arrays named `kick`, `hat`, `snare`, and `tom`. A three-lane input starts with an empty tom row. The host supplies a `SoundPack` to `Clicker`. For a custom drum loop, use `resolveDrumLoopSounds(click, pattern, sounds)` as the scheduled sound resolver. The tom uses the `tom` slot. For example, set `tom: ['/audio/tom1.mp3', 1, 0.52]` for the Bipium recording on a host serving those assets.

In the browser runtime, use `loopPattern.tom` and `soundUrls.tom` or the `loopTom` and `soundTomUrl` query parameters. See [the API guide](../../public/api.md).
