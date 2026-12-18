# BDS transport decision

**Status:** Separate preview profile documented; no in-game transport is enabled.

## Current boundary

The baseline Behavior Pack observer remains on `@minecraft/server` 1.2.0 and writes observations to the BDS script log. The Node.js Bridge Service accepts authenticated HTTP observations. The Node.js sender client has an end-to-end test against that service, but it is not a Minecraft Script API module.

## Why the baseline remains unchanged

Microsoft documents `@minecraft/server-net` as BDS-only: it does not run in the Minecraft client or Realms. The module is pre-release. Microsoft also documents `@minecraft/server-admin` as pre-release and BDS-only. Its `ServerSecrets` API can provide secret placeholders from BDS configuration, but that capability must be verified on the exact target build.

The baseline pack therefore does not acquire either dependency. See [the separate BDS preview 1.27 profile](../profiles/bds-preview-1.27/README.md).

## Preview profile decision

The current primary Microsoft module reference lists `@minecraft/server-net` version `1.0.0-beta.1.27.0-preview.20`. The `@minecraft/server-admin` reference lists the same version. An experimental documentation view surfaced a later preview suffix, so the project records the primary-reference pin but does not treat it as a verified BDS release matrix.

The peer versions of `@minecraft/server` and `@minecraft/common` must be resolved against an exact BDS build before a manifest or runtime adapter is created. No guessed dependency versions will be committed.

## Security requirements

- Store credentials in BDS server secrets; never embed tokens in pack files or source control.
- Send the credential only as the Bridge Service's expected Bearer authorization over HTTPS.
- Verify that `SecretString` is accepted by the exact `HttpHeader` implementation before relying on it.
- Use an explicit trusted destination and bounded request behavior.
- Do not expose the development bridge publicly or accept destinations from untrusted input.
- A transport failure must not trigger gameplay actions.

## Contract test harness

`bridge-service/bds-transport-contract.mjs` and its test file exercise the security and failure-handling contract with injected fake secret and HTTP providers. They check HTTPS and host allowlisting, secret lookup, payload bounds, timeouts, retry limits, and fail-closed behavior.

These are mocked contract tests, not BDS integration tests. The injected secret provider is deliberately not presented as an implementation of `ServerSecrets`.

See [BDS transport testing](BDS-TRANSPORT-TESTING.md).

## Entry criteria

1. Select an exact BDS preview binary/build.
2. Pin every Script API peer dependency for that build.
3. Verify BDS secret configuration and HTTP destination/TLS behavior.
4. Implement the adapter in a separate profile and manifest.
5. Test missing credentials, endpoint rejection, timeout, response errors, and bounded retry behavior.
6. Run a disposable BDS integration test before marking the profile supported.

## Current tested boundary

Automated Node.js tests exercise the Bridge Service and its Node.js HTTP sender on loopback, plus the mocked BDS transport contract. They do not execute inside Minecraft, prove Script API compatibility, or establish in-game connectivity. The preview profile remains documentation-only.
