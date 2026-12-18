# Bridge protocol

**Status:** Draft 0.1.0. Messages are UTF-8 JSON and include a protocol version and unique message ID.

## Common envelope

```json
{
  "protocol_version": "0.1",
  "message_id": "unique-id",
  "session_id": "session-id",
  "sent_at": "2026-01-01T00:00:00Z",
  "type": "observation",
  "payload": {}
}
```

The timestamp is illustrative; implementations must generate the actual UTC time.

## Observation

See [observation.schema.json](../schemas/observation.schema.json). Keep observations minimal and bounded. Do not send chat history, account identifiers, or unrelated personal information by default.

The bridge service enforces the envelope and payload shape in code, including finite coordinates, bounded strings, and at most 64 nearby entity entries. The Behavior Pack currently emits no more than 32 entries.

## Action proposal

See [action-proposal.schema.json](../schemas/action-proposal.schema.json). AI output is a proposal, not an instruction. The server-side policy engine must validate it before execution.

## Reliability and service limits

- Reject unknown protocol versions, oversized payloads, and invalid JSON.
- Require bearer-token authentication for observation submission.
- Enforce per-session duplicate-message detection and a rate limit of 60 accepted messages per minute.
- Limit request bodies to 64 KiB.
- Expire inactive in-memory sessions after 30 minutes.
- Treat timeouts and disconnects as no-action.
- Retry an action only with an idempotency key and proof that retry is safe.

The current service is a local development component. It binds to loopback by default, does not persist observations, and is not yet connected to the Behavior Pack. Production deployment requires TLS, secret rotation, monitoring, and a separate security review.
