# Compatibility policy

## Target

Minecraft Bedrock 1.20 and newer, subject to verification.

## Evidence required for support

Record all of the following:

- Minecraft Bedrock version;
- Bedrock Dedicated Server version/build;
- Behavior Pack manifest format;
- exact Script API dependencies;
- bridge protocol version;
- smoke-test result;
- known limitations.

Do not use floating or guessed Script API dependencies. Pin the tested module version for each release.

## Baseline Script API

Microsoft's version mapping associates `@minecraft/server` 1.2.0 with Minecraft 1.20.0. The observer prototype pins this baseline. It is not proof that every 1.20+ game/BDS release has been tested.

## Separate BDS network profile

The `@minecraft/server-net` and `@minecraft/server-admin` modules are documented as pre-release and BDS-only. They are not enabled in the baseline Behavior Pack. A design-only preview profile records the currently documented 1.27 preview module versions, while leaving peer dependencies unresolved until an exact BDS build is selected.

See [BDS preview transport profile](../profiles/bds-preview-1.27/README.md) and [transport decision](TRANSPORT.md).

## Support matrix

| Target | Script API | Status |
|---|---|---|
| Bedrock 1.20.x | `@minecraft/server` 1.2.0 baseline | Experimental; BDS runtime untested |
| Bedrock 1.21.x | Exact version not verified | Unverified |
| BDS 1.27 preview transport | server-net/admin preview pins documented; peer versions unresolved | Design-only; not installable |
| Newer | Not yet verified | Unverified |

Do not mark a row Supported until repeatable tests pass on that exact release. Identify experimental APIs as experimental.
