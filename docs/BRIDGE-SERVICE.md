# Observation Bridge Service

**Version:** 0.2.0  
**Status:** Local development service; not connected to the Behavior Pack yet.

## Scope

The service accepts read-only observation messages at `POST /v1/observations`. It validates the protocol envelope and payload, authenticates callers with a bearer token, rejects duplicate message IDs, limits request size and per-session request rate, and expires inactive in-memory sessions.

It does not call an AI provider, issue Minecraft commands, modify a world, or persist player observations.

## Requirements

- Node.js 22 or newer.
- No third-party runtime dependencies.

## Run locally

Generate a private token of at least 32 characters. Keep it out of source control and do not share it in screenshots or issue reports.

Linux, macOS, or Termux:

```sh
export BRIDGE_TOKEN="$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')"
npm run start:bridge
```

Windows PowerShell:

```powershell
$env:BRIDGE_TOKEN = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
npm run start:bridge
```

The server binds to `127.0.0.1:8787` by default. Optional settings are `BRIDGE_HOST` and `BRIDGE_PORT`. Do not expose this development service to the public internet. A production deployment will require TLS, secret rotation, stronger operational monitoring, and an explicit network threat review.

Health check:

```sh
curl http://127.0.0.1:8787/health
```

The health endpoint exposes only a static service status.

## API

`POST /v1/observations`

Headers:

- `Authorization: Bearer <BRIDGE_TOKEN>`
- `Content-Type: application/json`

Body: the exact envelope defined by [observation.schema.json](../schemas/observation.schema.json).

Successful response: HTTP `202` with `accepted`, `protocol_version`, `session_id`, and `message_id`.

Important rejection statuses:

| Status | Meaning |
|---|---|
| 400 | Invalid JSON or observation |
| 401 | Missing or invalid bearer token |
| 404 | Unknown route |
| 409 | Duplicate message ID in the active session window |
| 413 | Request body exceeds 64 KiB |
| 415 | Content type is not JSON |
| 429 | More than 60 accepted messages per session per minute |
| 503 | In-memory session capacity reached |

Sessions are held in memory, expire after 30 minutes of inactivity, and are lost when the service restarts. This is intentional for the first local milestone.

## Node.js sender client

`bridge-service/client.mjs` provides `postObservation()` for a trusted Node.js process that needs to submit an observation to this service. It requires an explicit endpoint and token, enforces HTTP/HTTPS, limits request size, and applies a bounded timeout.

This is a Node.js client, not a Bedrock Script API adapter. Do not put the bearer token in Behavior Pack source. See [the transport decision](TRANSPORT.md) before attempting BDS integration.

## Tests

```sh
npm test
```

The tests use Node's built-in test runner and an ephemeral loopback port. They verify the HTTP service and the Node.js sender end-to-end. They do not require Minecraft or a running BDS instance.

## Integration boundary

The current Behavior Pack writes observations to the BDS script log. It does not send HTTP requests. Do not assume this service is already connected to Minecraft. The next integration step must account for the documented BDS networking restrictions and must keep the server authenticated and read-only.
