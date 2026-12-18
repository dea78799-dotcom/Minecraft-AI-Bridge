# Minecraft AI Bridge

An open-source bridge for AI-assisted Minecraft Bedrock gameplay.

> **Status:** Architecture and early scaffolding only. This repository does not yet contain a working Minecraft integration.
>
> **Compatibility:** Minecraft Bedrock 1.20+ is the long-term target. No version is considered supported until its exact BDS and Script API versions pass documented tests.

## Goals

- Configurable AI autonomy.
- Minimal observations through documented Bedrock Script APIs.
- Structured, auditable AI proposals.
- Server-side validation before any action.
- A player-controlled pause and stop mechanism.
- Version-specific compatibility adapters.

## Autonomy levels

| Level | Mode | Permission |
|---|---|---|
| 0 | Observe | Read permitted state; no actions |
| 1 | Advise | Explain and recommend |
| 2 | Confirm | Propose actions; require player approval |
| 3 | Autonomous | Execute only policy-allowed actions |

The player can lower autonomy or stop control at any time. Level 3 remains bounded by server-side policy.

## Planned architecture

```text
Android Bedrock client
        │ joins
        ▼
Bedrock Dedicated Server
Behavior Pack / Script API
        │ authenticated messages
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

The project will use documented APIs only. It will not inject into the Minecraft app, read private process memory, or depend on undocumented packets.

## Repository layout

- `docs/ARCHITECTURE.md` — components and data flow
- `docs/COMPATIBILITY.md` — version support policy
- `docs/PROTOCOL.md` — message format and reliability
- `docs/SECURITY.md` — trust boundaries and controls
- `schemas/` — JSON message schemas
- `.github/ISSUE_TEMPLATE/` — issue forms

## Development status

| Component | Status |
|---|---|
| Architecture and scope | Initial draft |
| Protocol schemas | Initial draft |
| BDS behavior pack | Not implemented |
| Bridge service | Not implemented |
| AI provider adapter | Not implemented |
| Policy engine | Not implemented |
| Compatibility tests | Not implemented |

## Roadmap

1. Review architecture and protocol.
2. Build a minimal BDS behavior pack for bounded observations.
3. Build and authenticate the bridge service.
4. Add schema validation and deterministic tests.
5. Add configurable autonomy and a reliable stop mechanism.
6. Add approval flow and bounded action execution.
7. Verify each supported Minecraft version.
8. Publish releases and examples.

See [CONTRIBUTING.md](CONTRIBUTING.md). Never publish tokens, private server addresses, or personal data in issues.

## License

MIT. See [LICENSE](LICENSE).
