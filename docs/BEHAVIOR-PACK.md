# Behavior Pack: Observer 0.1.0

## Scope

This prototype captures one observation when a player spawns or respawns. It records:

- dimension identifier;
- player position, rounded to two decimal places;
- up to 32 nearby non-player entities within 16 blocks, represented by type ID and distance.

It does not read inventory, chat, account identifiers, or player names. It does not modify blocks, entities, inventory, or player state. It does not send network requests. Observations are written to the Bedrock Dedicated Server script log.

## Requirements

- Bedrock Dedicated Server with a stable `@minecraft/server` API that satisfies the declared dependency.
- The Behavior Pack enabled for the server world.
- The server version must support the pack's declared minimum engine version.

The manifest pins `@minecraft/server` to `1.2.0`, the documented API baseline associated with Bedrock 1.20.0. This is a declared compatibility baseline, not proof that every later BDS release has been tested.

## Install on a test server

1. Stop the test BDS instance.
2. Copy the `behavior_pack` directory into the server's `behavior_packs` directory.
3. Add the pack UUID from `manifest.json` to the world's `world_behavior_packs.json`, using the pack version `[0, 1, 0]`.
4. Start the server and join with a test world.
5. Check the BDS content/script log for the line beginning `[Minecraft AI Bridge]`.

Do not test first on a valuable survival world. Use a disposable test world and keep a backup.

## Expected log behavior

On initial spawn and each respawn, one JSON observation line is written. No continuous polling is performed.

If the pack fails to load, check the BDS content log for manifest, dependency, or JavaScript errors.

## Verification status

- JSON syntax: validated locally.
- JavaScript syntax: validated locally.
- Runtime behavior in BDS: not yet tested.
- Android local-world support: not provided by this BDS-only prototype.
