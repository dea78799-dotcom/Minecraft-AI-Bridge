# Architecture

**Status:** Draft 0.1.0

## Principles

1. Server-authoritative integration: the behavior pack runs on Bedrock Dedicated Server.
2. Explicit permissions: every future action is checked against player policy.
3. Fail closed: malformed, stale, unauthenticated, or unsupported messages are rejected.
4. Player control: pause and stop do not depend on the AI provider.
5. Version isolation: API differences stay behind compatibility adapters.
6. Inspectability: decisions and outcomes have structured event records.
7. Data minimization: collect only state needed for the enabled feature.

## Current implementation

The Observer 0.1.0 Behavior Pack captures a bounded snapshot on player spawn/respawn and writes it to the BDS script log. It does not make network requests or modify gameplay. See [BEHAVIOR-PACK.md](BEHAVIOR-PACK.md).

## Planned components

### Minecraft adapter
A Behavior Pack using documented `@minecraft/server` APIs. It gathers approved observations and, in a later milestone, may execute only validated actions supported by the selected API version.

### Bridge service
Authenticates BDS; validates message size, schema, sequence, and timestamp; enforces rate limits and timeouts; maintains session policy; rejects disallowed actions; and records audit events.

### AI Engine
A provider-independent interface that interprets observations and produces structured proposals. Provider credentials stay on the bridge/AI host and never enter the Behavior Pack or source control.

### Policy and action controller
AI output is untrusted input and must never execute directly. The controller validates action type, parameters, player permission, cooldown, and current game state.

## Planned data flow

1. BDS adapter emits a bounded observation.
2. Bridge validates it and associates it with a session.
3. AI Engine returns a structured proposal.
4. Policy engine validates the proposal.
5. Levels 0 and 1 execute no gameplay action.
6. Level 2 requires player approval.
7. Level 3 executes only explicitly allowed actions.
8. Controller records the outcome.

## Stop behavior

The stop control must be local to the controller and require no AI round trip. It rejects new proposals, cancels queued proposals where possible, clears active control, records the event, and requires explicit player action to resume.

## Initial non-goals

- Injecting into the Android Minecraft application.
- Reading private process memory or undocumented packets.
- Promising direct touch-input emulation.
- Supporting Realms through server-only networking APIs.
- Claiming universal 1.20+ compatibility without per-version tests.
