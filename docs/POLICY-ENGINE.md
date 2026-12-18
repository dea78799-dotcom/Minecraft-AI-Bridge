# Action policy engine

**Status:** Implemented as a pure decision module; no Minecraft action executor is connected.

The policy engine treats every AI action as an untrusted proposal. It validates the envelope, timestamp, action name, exact parameter shape, coordinate types, and action-specific distance limits. Unknown fields fail closed.

## Autonomy levels

| Level | Policy |
|---|---|
| 0 — Observe | Deny gameplay actions. Always permit a stop signal. |
| 1 — Advise | Deny gameplay actions. Always permit a stop signal. |
| 2 — Confirm | Require the exact proposal_id to be approved by the player. |
| 3 — Bounded | Permit only bounded actions listed below; block interaction still requires player approval. |

The proposal's requires_confirmation field is informational only. The policy engine does not trust the AI to decide whether confirmation is necessary.

## Action limits

- look_at: finite target coordinates; target must be within 64 blocks when player position is supplied.
- move_to_safe_position: finite destination coordinates; player position is required and destination must be within 8 blocks.
- interact_with_block: integer block coordinates; player position is required and block must be within 6 blocks. Always requires explicit approval, including at level 3.
- stop: accepts no parameters and is permitted at every autonomy level.

Proposals must be no more than 30 seconds old and no more than 5 seconds in the future. This freshness check is not a substitute for transport-layer replay protection.

## API

evaluateActionProposal({ proposal, autonomyLevel, playerPosition, approvedProposalId, now })

Returns allowed, requires_confirmation, reason, and, when applicable, a normalized action. It does not execute actions, access Minecraft, call commands, or modify a world. A future action controller must re-check policy immediately before execution and implement a separate emergency stop.

## Verification boundary

Unit tests use synthetic proposals and positions. They do not prove in-game collision safety, pathfinding safety, block semantics, or Minecraft-version compatibility. No action controller is implemented.
