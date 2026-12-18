# Minecraft AI Bridge

An open-source bridge for AI-assisted Minecraft Bedrock gameplay.

> **Status:** Early development. The repository contains a read-only Behavior Pack observer prototype, a local observation bridge service, a tested Node.js sender client, and a mocked BDS transport contract harness, a pure action-policy decision module, and an in-memory approval manager. The Behavior Pack and service are not connected yet; no AI connection or autonomous gameplay implementation exists.
>
> **Compatibility:** Minecraft Bedrock 1.20+ is the long-term target. No version is considered supported until its exact BDS and Script API versions pass documented tests.

## Current milestones

### Observer 0.1.0

The Behavior Pack captures a bounded snapshot when a player spawns or respawns: dimension identifier, player position, and up to 32 nearby non-player entities within 16 blocks.

Snapshots are written to the Bedrock Dedicated Server log. The prototype does not send network requests, read chat or inventory, modify the world, or control the player.

See [Behavior Pack setup and verification](docs/BEHAVIOR-PACK.md).

### Observation Bridge Service 0.2.0

A local Node.js 22 service is available at `POST /v1/observations`. It authenticates requests, validates the observation envelope and payload, rejects duplicate message IDs, bounds request size, applies per-session rate limits, and expires inactive in-memory sessions.

A Node.js sender client submits observations to the service. End-to-end tests exercise that client against a running local service. This does not yet connect Minecraft to the service.

See [Bridge Service setup and API](docs/BRIDGE-SERVICE.md).

### BDS transport contract harness

A mocked, runtime-neutral harness tests the future transport security contract: secret-provider lookup, HTTPS-only endpoints, hostname allowlisting, bounded payloads, timeouts, bounded transient retries, and fail-closed behavior.

It does not import Minecraft Script APIs or claim to test BDS. See [BDS transport testing](docs/BDS-TRANSPORT-TESTING.md).

### Action policy and approval

The policy engine validates AI proposals against autonomy levels and bounded action rules. A separate in-memory approval manager supports expiring, one-time, session-bound approvals. Neither module executes Minecraft actions. See [Action policy engine](docs/POLICY-ENGINE.md) and [Approval manager](docs/APPROVAL-MANAGER.md).\n\n### Action policy engine\n\nA pure decision module validates AI proposals against autonomy levels, freshness limits, strict parameter shapes, and bounded action distances. Block interactions always require player approval. It does not execute Minecraft actions. See [Action policy engine](docs/POLICY-ENGINE.md).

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

**Platform limitation:** `@minecraft/server-net` is documented as BDS-only and does not run on the Android game client or Realms. It is pre-release. The baseline pack does not include it. A separate design-only preview profile records the currently documented API pins and security requirements; it is not yet installable or runtime-tested. See [BDS preview profile](profiles/bds-preview-1.27/README.md) and [transport decision](docs/TRANSPORT.md).

The project uses documented APIs only. It will not inject into the Minecraft app, read private process memory, or depend on undocumented packets.

## Repository layout

- `behavior_pack/` — read-only Bedrock observer
- `bridge-service/` — authenticated local HTTP service, sender client, contract harness, and tests
- `profiles/bds-preview-1.27/` — design-only BDS preview transport profile
- `docs/ARCHITECTURE.md` — components and data flow
- `docs/BEHAVIOR-PACK.md` — observer installation and verification
- `docs/BRIDGE-SERVICE.md` — local bridge setup and API
- `docs/COMPATIBILITY.md` — version support policy
- `docs/TRANSPORT.md` — BDS transport compatibility decision
- `docs/BDS-TRANSPORT-TESTING.md` — mocked contract test boundary
- `docs/PROTOCOL.md` — message format and reliability
- `docs/SECURITY.md` — trust boundaries and controls
- `schemas/` — JSON message schemas
- `tools/validate_pack.py` — static pack checks

## Development status

| Component | Status |
|---|---|
| Architecture and protocol | Initial draft |
| Read-only BDS observer | Prototype; runtime not yet tested |
| Local observation bridge | Implemented; CI tested |
| Node.js sender client | Implemented; end-to-end CI tested on loopback |
| BDS transport contract harness | Mocked policy tests; CI tested |\n| Action policy engine | Implemented; synthetic unit tests |
| Approval manager | Implemented; in-memory synthetic unit tests |
| BDS preview transport profile | Design-only; not installable |
| Behavior Pack to bridge transport | Not implemented |
| AI provider adapter | Not implemented |
| Policy engine | Implemented; synthetic unit tests |
| Approval manager | Implemented; in-memory synthetic unit tests |
| Action controller | Not implemented |
| Compatibility tests | Static and mocked tests only; no in-game runtime verification |

## Roadmap

1. Verify the observer on a disposable BDS test world.
2. Resolve an exact BDS preview build and all peer API versions.
3. Implement and test the separate BDS transport profile.
4. Connect BDS observations to the service using a supported transport.
5. Add configurable autonomy and a reliable stop mechanism.
6. Add approval flow and bounded action execution.
7. Verify each supported Minecraft version.
8. Publish releases and examples.

See [CONTRIBUTING.md](CONTRIBUTING.md). Never publish tokens, private server addresses, or personal data in issues.

## License

MIT. See [LICENSE](LICENSE).
