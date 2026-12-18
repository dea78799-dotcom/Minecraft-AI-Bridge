#!/usr/bin/env python3
"""Validate static metadata for the Minecraft AI Bridge observer and profiles."""

import json
import pathlib
import re
import uuid

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "behavior_pack" / "manifest.json"
SCHEMA_DIR = ROOT / "schemas"
PREVIEW_PROFILE_PATH = ROOT / "profiles" / "bds-preview-1.27" / "profile.json"


def fail(message: str) -> None:
    print(f"FAIL: {message}")
    raise SystemExit(1)


def read_json(path: pathlib.Path, label: str) -> dict:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        fail(f"cannot read {label}: {error}")
    if not isinstance(value, dict):
        fail(f"{label} must contain a JSON object")
    return value


def validate_baseline() -> pathlib.Path:
    manifest = read_json(MANIFEST_PATH, "Behavior Pack manifest")

    if manifest.get("format_version") != 2:
        fail("manifest format_version must be 2")

    header = manifest.get("header", {})
    if header.get("min_engine_version") != [1, 20, 0]:
        fail("minimum engine version must remain [1, 20, 0]")

    modules = manifest.get("modules", [])
    script_modules = [module for module in modules if module.get("type") == "script"]
    if len(script_modules) != 1:
        fail("expected exactly one script module")

    script = script_modules[0]
    if script.get("entry") != "scripts/main.js":
        fail("unexpected script entry point")

    entry_path = ROOT / "behavior_pack" / script["entry"]
    if not entry_path.is_file():
        fail(f"missing script entry point: {entry_path}")

    uuids = [header.get("uuid")] + [module.get("uuid") for module in modules]
    if len(set(uuids)) != len(uuids):
        fail("manifest UUID values must be unique")

    for value in uuids:
        try:
            uuid.UUID(value)
        except (ValueError, TypeError, AttributeError):
            fail(f"invalid UUID: {value!r}")

    dependencies = manifest.get("dependencies", [])
    server_dependencies = [
        item for item in dependencies
        if item.get("module_name") == "@minecraft/server"
    ]
    if len(server_dependencies) != 1 or server_dependencies[0].get("version") != "1.2.0":
        fail("expected exactly one @minecraft/server dependency pinned to 1.2.0")

    experimental_modules = {
        item.get("module_name")
        for item in dependencies
        if item.get("module_name") in {"@minecraft/server-net", "@minecraft/server-admin"}
    }
    if experimental_modules:
        fail("experimental BDS-only modules must not be added to the 1.20 baseline")

    source = entry_path.read_text(encoding="utf-8")
    if re.search(r"\b(fetch|WebSocket|runCommand|setBlockType|spawnEntity)\s*\(", source):
        fail("observer source contains a disallowed network or world-mutation call")

    return entry_path


def validate_preview_profile() -> None:
    profile = read_json(PREVIEW_PROFILE_PATH, "BDS preview profile")
    if profile.get("profile_id") != "bds-net-preview-1.27":
        fail("unexpected BDS preview profile ID")
    if profile.get("schema_version") != 1:
        fail("unsupported BDS preview profile schema version")
    if profile.get("status") != "design-only" or profile.get("installable") is not False:
        fail("BDS preview profile must remain design-only and non-installable")
    if profile.get("runtime") != "bedrock_dedicated_server_only":
        fail("BDS preview profile must be restricted to Bedrock Dedicated Server")

    target = profile.get("target", {})
    if target.get("minecraft_version") != "1.27.0-preview" or target.get("bds_build") is not None:
        fail("preview profile must identify its preview line and leave the unverified BDS build unresolved")

    modules = profile.get("modules")
    if not isinstance(modules, list):
        fail("preview profile modules must be a list")
    by_name = {item.get("name"): item for item in modules if isinstance(item, dict)}
    if len(by_name) != len(modules):
        fail("preview profile module names must be valid and unique")

    pinned_version = "1.0.0-beta.1.27.0-preview.20"
    for name in ("@minecraft/server-net", "@minecraft/server-admin"):
        item = by_name.get(name)
        if not item or item.get("version") != pinned_version:
            fail(f"{name} must use the documented preview pin {pinned_version}")

    for name in ("@minecraft/server", "@minecraft/common"):
        item = by_name.get(name)
        if not item or item.get("version") is not None:
            fail(f"{name} must remain explicitly unresolved until an exact BDS build is selected")

    security = profile.get("security", {})
    if security.get("credential_source") != "BDS ServerSecrets":
        fail("preview profile must source credentials from BDS ServerSecrets")
    if security.get("credential_in_source_code") is not False:
        fail("preview profile must prohibit credentials in source code")
    if security.get("transport") != "HTTPS":
        fail("preview profile must require HTTPS")
    if security.get("destination_policy") != "explicit_allowlist":
        fail("preview profile must require an explicit destination allowlist")
    if security.get("gameplay_on_transport_failure") != "no_action":
        fail("transport failure must never trigger gameplay actions")

    if not isinstance(profile.get("entry_criteria"), list) or not profile["entry_criteria"]:
        fail("preview profile must define entry criteria")
    if not isinstance(profile.get("references"), list) or len(profile["references"]) < 3:
        fail("preview profile must include its Microsoft API references")


def main() -> None:
    entry_path = validate_baseline()

    for schema_path in SCHEMA_DIR.glob("*.json"):
        read_json(schema_path, f"schema {schema_path.name}")

    validate_preview_profile()

    print(
        "PASS: baseline manifest, UUIDs, entry point, pinned dependency, "
        "schemas, read-only source, isolated BDS preview profile, and security constraints"
    )


if __name__ == "__main__":
    main()
