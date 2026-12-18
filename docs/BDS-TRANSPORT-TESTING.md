# BDS transport contract harness

**Status:** Mocked contract tests only. This is not a Bedrock Script API adapter and does not prove BDS runtime compatibility.

## What is covered

`bridge-service/bds-transport-contract.mjs` defines a runtime-neutral contract for a future BDS adapter. The secret provider is injected so a future BDS-specific layer can bind it to `ServerSecrets` without placing a token in pack source.

The contract enforces:

- HTTPS only, exact `/v1/observations` path, and explicit hostname allowlist;
- no URL credentials, query string, or fragment;
- server-side secret-provider lookup and minimum token length;
- 64 KiB request bound and request timeout;
- bounded retries for network failures, HTTP 429, and selected 5xx responses;
- no retry for authentication, schema, content-type, or payload-size rejection;
- a safe failure result when the transport remains unavailable.

The contract intentionally has no gameplay action callback. A failed observation send cannot trigger in-game actions.

## Run

```sh
npm test
```

## Important test boundary

The tests inject a fake secret provider and fake HTTP request function. They validate policy and control flow, not the actual `@minecraft/server-net`, `@minecraft/server-admin`, `ServerSecrets`, BDS configuration, TLS stack, or a live Bridge Service connection from Minecraft.

A real adapter must not be implemented until an exact BDS build and all peer API versions are selected and tested. After that, add a disposable BDS integration test and retain these contract tests.
