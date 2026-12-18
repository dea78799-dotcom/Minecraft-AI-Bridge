# Approval manager

**Status:** Implemented as an in-memory confirmation and one-time approval registry. It is not connected to a player-facing UI or action executor.

## Lifecycle

1. The policy engine returns a decision requiring confirmation.
2. The application calls `requestApproval(proposal)` and displays the exact action, target, and parameters to the player.
3. Only a deliberate player confirmation event may call `confirmApproval(requestId)`. A rejection event calls `rejectApproval(requestId)`.
4. Immediately before policy evaluation/execution, call `consumeApproval({ approvalId, proposal })`.
5. Pass the returned proposal ID as `approvedProposalId` to `evaluateActionProposal`. A null result means the approval is absent, expired, revoked, mismatched, or already consumed.

A request ID cannot authorize an action. Only `confirmApproval` creates a separate opaque approval ID. The grant is bound to the session, proposal ID, action, and parameters. Changing any of these invalidates the match. A grant is one-time and is deleted when successfully consumed.

## Limits

- Default lifetime: 20 seconds; configurable maximum: 120 seconds.
- Default combined request/grant capacity: 100; configurable maximum: 10,000.
- Expired entries are pruned during manager operations.
- Pending requests can be rejected; grants can be revoked individually or all entries for a session can be revoked.
- State is in memory only. Restarting the process invalidates all requests and grants.

## API

- `createApprovalManager({ ttlMs, maxPending, now })`
- `requestApproval(proposal)`
- `confirmApproval(requestId)`
- `rejectApproval(requestId)`
- `consumeApproval({ approvalId, proposal })`
- `revokeApproval(approvalId)`
- `revokeSession(sessionId)`
- `pendingRequestCount`, `activeApprovalCount`, `pendingCount`
- `fingerprintActionProposal(proposal)`

## Security boundary

This module does not prove that a real human clicked a confirmation control. The future UI must show the action details and invoke `confirmApproval` only from a deliberate player interaction. Never expose approval IDs in public logs or send them to the AI provider.

This module is process-local and is not a distributed approval store. A multi-instance deployment needs shared, atomic, expiring, one-time storage. The action controller must consume the grant and re-evaluate policy immediately before execution. No Minecraft actions are executed by this module.
