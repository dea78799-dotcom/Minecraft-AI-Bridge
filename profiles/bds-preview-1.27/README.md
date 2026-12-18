# BDS Network Transport Profile — Preview 1.27

**Profile ID:** `bds-net-preview-1.27`  
**Status:** Design-only; not installable or supported.  
**Purpose:** Define a separately versioned integration target without changing the stable Observer 0.1.0 pack.

## Target API evidence

Microsoft's current `@minecraft/server-net` reference lists:

- Minecraft/BDS reference line: 1.27.0 preview
- `@minecraft/server-net`: `1.0.0-beta.1.27.0-preview.20`
- Module status: pre-release
- Runtime: Bedrock Dedicated Server only; not the Android game client or Realms

Microsoft's `@minecraft/server-admin` reference lists the same preview dependency version and documents `ServerSecrets` for retrieving secret placeholders from BDS configuration.

References:
- https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-net/minecraft-server-net
- https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-admin/minecraft-server-admin
- https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-admin/serversecrets

## Pinned / unresolved dependencies

| Module | Version | Decision |
|---|---|---|
| `@minecraft/server-net` | `1.0.0-beta.1.27.0-preview.20` | Pin from current Microsoft module reference |
| `@minecraft/server-admin` | `1.0.0-beta.1.27.0-preview.20` | Pin from current Microsoft module reference |
| `@minecraft/server` | Not pinned | Resolve against the exact BDS build before creating a manifest |
| `@minecraft/common` | Not pinned | Resolve peer dependency against the exact BDS build |

The experimental documentation also surfaced a later preview suffix. This profile deliberately does not adopt it because the primary module reference and the experimental view are not aligned. Reconcile the exact release before changing pins.

## Security contract

1. Obtain the bridge token through BDS `ServerSecrets`; never put a literal token in pack JavaScript, the manifest, source control, logs, or distributed archives.
2. Send the token only as the service's expected `Authorization: Bearer` credential over HTTPS. Verify that the selected BDS API version accepts the secret placeholder in the HTTP header.
3. Keep the Bridge Service behind a trusted network boundary. The existing loopback-only development listener is not remotely reachable from a separate BDS host.
4. Configure an explicit outbound destination. Do not accept arbitrary URLs from world data, players, or AI output.
5. Bound payload size, request frequency, queue length, and retry count. Do not retry authentication or schema failures.
6. Treat transport failure as observation loss, not as permission to execute gameplay actions.

## Entry criteria before implementation

- [ ] Select and record the exact BDS binary/build (1.27 preview build).
- [ ] Resolve and pin all peer module versions, including `@minecraft/server` and `@minecraft/common`.
- [ ] Confirm the BDS configuration format and secret name mapping on that build.
- [ ] Confirm outbound HTTPS, allowed destinations, and TLS behavior on that build.
- [ ] Implement a separate Behavior Pack manifest/profile; do not edit the baseline manifest.
- [ ] Add static validation and tests for missing secrets, malformed endpoint, rejected destination, timeout, non-2xx response, and bounded retry behavior.
- [ ] Run a disposable BDS integration test and record logs with secrets redacted.
- [ ] Only then mark this profile as runtime-tested.

## Current limitation

No BDS binary/runtime is available in this repository's CI. This profile is documentation only. It does not connect the Observer to the Bridge Service and does not enable AI or player control.
