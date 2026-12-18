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

## Compatibility adapter

Keep version-specific API usage inside the Minecraft adapter. The bridge protocol remains independent of Minecraft's internal API version.

## Support matrix

| Minecraft Bedrock | BDS | Script API | Status |
|---|---|---|---|
| 1.20.x | Not verified | Not pinned | Planned |
| 1.21.x | Not verified | Not pinned | Planned |
| Newer | Not verified | Not pinned | Planned |

Do not mark a row Supported until repeatable tests pass. Identify experimental APIs as experimental.
