# BDS transport decision

**Status:** Integration design; no in-game transport is enabled yet.

## Current boundary

The Behavior Pack observer remains on the `@minecraft/server` 1.2.0 baseline and writes observations to the BDS script log. The Node.js Bridge Service accepts authenticated HTTP observations. The Node.js sender client has an end-to-end test against that service, but it is not a Minecraft Script API module.

## Why server-net is not enabled in the baseline pack

Microsoft documents `@minecraft/server-net` as BDS-only: it does not run in the Minecraft client or Realms. Microsoft also labels the module pre-release and its current manifest example is a preview-version dependency. The project must not silently add that dependency to the existing 1.20.0 / `@minecraft/server` 1.2.0 compatibility baseline.

References:

- [Microsoft: server-net module](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-net/minecraft-server-net)
- [Microsoft: Script Module Versioning](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/versioning)

## Required design for a future native BDS transport

Before enabling a Script API network adapter:

1. Create a separately versioned BDS transport profile with an exact tested Minecraft/BDS and Script API matrix.
2. Confirm the exact `@minecraft/server-net` and peer dependency versions from the target release.
3. Keep credentials out of JavaScript source and distributable pack files. A token embedded in a Behavior Pack is extractable and is not a secret.
4. Use an approved secret-storage mechanism supported by the exact target BDS release, or use a local sidecar with a separately secured channel.
5. Restrict outbound destinations and keep the bridge bound to a trusted interface. Do not expose the development service publicly.
6. Add request timeout, bounded queueing, retry rules, duplicate handling, and explicit failure behavior.
7. Verify on a disposable BDS world before declaring the profile supported.

## Current tested boundary

The automated Node.js tests exercise the Bridge Service and its Node.js HTTP sender on loopback. They do not execute inside Minecraft, do not prove `@minecraft/server-net` compatibility, and do not establish in-game connectivity.
