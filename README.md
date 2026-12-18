# Minecraft AI Bridge

An open-source bridge for AI-assisted Minecraft Bedrock gameplay.

> **Status:** Early development. The repository contains a read-only Behavior Pack observer prototype, a local observation bridge service, and a tested Node.js sender client. The Behavior Pack and service are not connected yet; no AI connection or autonomous gameplay implementation exists.
>
> **Compatibility:** Minecraft Bedrock 1.20+ is the long-term target. No version is considered supported until its exact BDS and Script API versions pass documented tests.

## Current milestones

### Observer 0.1.0

The Behavior Pack captures a bounded snapshot when a player spawns or respawns: dimension identifier, player position, and up to 32 nearby non-player entities within 16 blocks.

Snapshots are written to the Bedrock Dedicated Server log. The prototype does not send network requests, read chat or inventory, modify the world, or control the player.

See [Behavior Pack setup and verification](docs/BEHAVIOR-PACK.md).

### Observation Bridge Service 0.2.0

A local Node.js 22 service is available at `POST /v1/observations`. It authenticates requests, validates the observation envelope and payload, rejects duplicate message IDs, bounds request size, applies per-session rate limits, and expires inactive in-memory sessions.

A Node.js sender client now submits observations to the service. End-to-end tests exercise that client against a running local service. This does not yet connect Minecraft to the service.

See [Bridge Service setup and API](docs/BRIDGE-SERVICE.md).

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
        │ authenticated messages (future integration)
        ▼
AI Bridge service
        │ validated observations / proposals
        ▼
AI Engine
        │
        ▼
Policy and Action Controller
```

**Platform limitation:** `@minecraft/server-net` is documented as BDS-only and does not run on the Android game client or Realms. It is also documented as pre-release. The project will not add it blindly to the existing 1.20.0 Script API baseline. See [the transport decision](docs/TRANSPORT.md).

The project uses documented APIs only. It will not inject into the Minecraft app, read private process memory, or depend on undocumented packets.

## Repository layout

- `behavior_pack/` — read-only Bedrock observer
- `bridge-service/` — authenticated local HTTP service, sender client, and tests
- `docs/ARCHITECTURE.md` — components and data flow
- `docs/BEHAVIOR-PACK.md` — observer installation and verification
- `docs/BRIDGE-SERVICE.md` — local bridge setup and API
- `docs/COMPATIBILITY.md` — version support policy
- `docs/TRANSPORT.md` — BDS transport compatibility decision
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
| Local observation bridge | Implemented; CI tested |
| Node.js sender client | Implemented; end-to-end CI tested on loopback |
| Behavior Pack to bridge transport | Not implemented |
| AI provider adapter | Not implemented |
| Policy engine | Not implemented |
| Action controller | Not implemented |
| Compatibility tests | Static checks only; no in-game runtime verification |

## Roadmap

1. Verify the observer on a disposable BDS test world.
2. Add repeatable pack validation and compatibility CI.
3. Complete a version-specific, securely authenticated BDS transport.
4. Connect BDS observations to the service using a supported transport.
5. Add configurable autonomy and a reliable stop mechanism.
6. Add approval flow and bounded action execution.
7. Verify each supported Minecraft version.
8. Publish releases and examples.

See [CONTRIBUTING.md](CONTRIBUTING.md). Never publish tokens, private server addresses, or personal data in issues.

## License

MIT. See [LICENSE](LICENSE).
