# Minecraft AI Bridge

An open-source bridge for AI-assisted Minecraft Bedrock gameplay.

> **Status:** Early development. The repository contains a read-only Behavior Pack observer prototype, but no AI connection or autonomous gameplay implementation.
>
> **Compatibility:** Minecraft Bedrock 1.20+ is the long-term target. No version is considered supported until its exact BDS and Script API versions pass documented tests.

## Current milestone: Observer 0.1.0

The Behavior Pack captures a bounded snapshot when a player spawns or respawns:

- dimension identifier;
- player position;
- up to 32 nearby non-player entities within 16 blocks.

Snapshots are written to the Bedrock Dedicated Server log. The prototype does not send network requests, read chat or inventory, modify the world, or control the player.

See [Behavior Pack setup and verification](docs/BEHAVIOR-PACK.md).

## Autonomy levels (planned)

| Level | Mode | Permission |
|---|---|---|
| 0 | Observe | Read permitted state; no actions |
| 1 | Advise | Explain and recommend |
| 2 | Confirm | Propose actions; require player approval |
| 3 | Autonomous | Execute only policy-allowed actions |

The player must be able to lower autonomy or stop control at any time. Level 3 remains bounded by server-side policy.

## Planned architecture

```text
Android Bedrock client
        │ joins
        ▼
Bedrock Dedicated Server
Behavior Pack / Script API
        │ authenticated messages (future)
        ▼
AI Bridge service
        │ validated observations / proposals
        ▼
AI Engine
        │
        ▼
Policy and Action Controller
```

**Platform limitation:** `@minecraft/server-net` is available only on Bedrock Dedicated Server, not the Android game client or Realms. The initial architecture therefore requires a BDS host. A phone-only local-world integration is not promised.

The project uses documented APIs only. It will not inject into the Minecraft app, read private process memory, or depend on undocumented packets.

## Repository layout

- `behavior_pack/` — read-only Bedrock observer
- `docs/ARCHITECTURE.md` — components and data flow
- `docs/BEHAVIOR-PACK.md` — observer installation and verification
- `docs/COMPATIBILITY.md` — version support policy
- `docs/PROTOCOL.md` — message format and reliability
- `docs/SECURITY.md` — trust boundaries and controls
- `schemas/` — JSON message schemas
- `tools/validate_pack.py` — static pack checks
- `.github/ISSUE_TEMPLATE/` — issue forms

## Development status

| Component | Status |
|---|---|
| Architecture and protocol | Initial draft |
| Read-only BDS observer | Prototype; runtime not yet tested |
| Bridge service | Not implemented |
| AI provider adapter | Not implemented |
| Policy engine | Not implemented |
| Action controller | Not implemented |
| Compatibility tests | Static checks only |

## Roadmap

1. Verify the observer on a disposable BDS test world.
2. Add repeatable pack validation and compatibility CI.
3. Build and authenticate the bridge service.
4. Add schema validation and deterministic tests.
5. Add configurable autonomy and a reliable stop mechanism.
6. Add approval flow and bounded action execution.
7. Verify each supported Minecraft version.
8. Publish releases and examples.

See [CONTRIBUTING.md](CONTRIBUTING.md). Never publish tokens, private server addresses, or personal data in issues.

## License

MIT. See [LICENSE](LICENSE).
