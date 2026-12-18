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

## Action proposal

See [action-proposal.schema.json](../schemas/action-proposal.schema.json). AI output is a proposal, not an instruction. The server-side policy engine must validate it before execution.

## Reliability

- Reject unknown protocol versions, oversized payloads, and invalid JSON.
- Enforce per-session sequence and rate limits.
- Treat timeouts and disconnects as no-action.
- Retry an action only with an idempotency key and proof that retry is safe.
