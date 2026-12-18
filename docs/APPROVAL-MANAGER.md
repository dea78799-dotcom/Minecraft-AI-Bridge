# Approval manager

**Status:** Implemented as an in-memory, one-time approval registry. It is not connected to a player-facing UI or action executor.

## Lifecycle

1. The policy engine returns a decision requiring confirmation.
2. The application calls `requestApproval(proposal)` and presents the action details to the player.
3. Only after an explicit player confirmation should the application retain the returned opaque `approvalId`.
4. Immediately before policy evaluation/execution, call `consumeApproval({ approvalId, proposal })`.
5. Pass the returned proposal ID as `approvedProposalId` to `evaluateActionProposal`. A null result means the approval is absent, expired, revoked, mismatched, or already consumed.

The approval is bound to the session, proposal ID, action, and parameters. Changing any of these invalidates the match. An approval is one-time and is deleted when successfully consumed.

## Limits

- Default lifetime: 20 seconds; configurable maximum: 120 seconds.
- Default pending capacity: 100 approvals; configurable maximum: 10,000.
- Expired entries are pruned during manager operations.
- Approvals can be revoked individually or for an entire session.
- State is in memory only. Restarting the service invalidates all approvals.

## API

- `createApprovalManager({ ttlMs, maxPending, now })`
- `requestApproval(proposal)`
- `consumeApproval({ approvalId, proposal })`
- `revokeApproval(approvalId)`
- `revokeSession(sessionId)`
- `pendingCount`
- `fingerprintActionProposal(proposal)`

## Security boundary

The manager records an approval; it does not prove that a real human clicked a confirmation control. The future UI must clearly show the action, target, and parameters and call the approval function only from a deliberate player interaction. Never expose approval IDs in public logs or send them to the AI provider.

This module is process-local and is not a distributed approval store. A multi-instance deployment needs shared, atomic, expiring, one-time storage. The action controller must consume the approval and re-evaluate the policy immediately before execution. No Minecraft actions are executed by this module.
