# Compatibility policy

## Target

Minecraft Bedrock 1.20 and newer, subject to verification.

## Evidence required for support

Record all of the following:

- Minecraft Bedrock version;
- Bedrock Dedicated Server version;
- Behavior Pack manifest format;
- exact `@minecraft/server` dependency;
- bridge protocol version;
- smoke-test result;
- known limitations.

Do not use floating or guessed Script API dependencies. Pin the tested module version for each release.

## Script API baseline

Microsoft's version mapping associates `@minecraft/server` 1.2.0 with Minecraft 1.20.0. The observer prototype pins this baseline. It is not proof that every 1.20+ game/BDS release has been tested.

Microsoft documents `@minecraft/server-net` as a pre-release module restricted to Bedrock Dedicated Server. It does not run in the Minecraft client or Realms. It must be evaluated as a separately versioned transport dependency rather than silently added to the current baseline. See [Transport decision](TRANSPORT.md).

## Support matrix

| Minecraft Bedrock | BDS | Script API | Status |
|---|---|---|---|
| 1.20.x | Not runtime-tested | 1.2.0 baseline | Experimental |
| 1.21.x | Not runtime-tested | 1.2.0 baseline | Unverified |
| Newer | Not runtime-tested | Not yet verified | Unverified |

Do not mark a row Supported until repeatable tests pass on that exact release. Identify experimental APIs as experimental.
