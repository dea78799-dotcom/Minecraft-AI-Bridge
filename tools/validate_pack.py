#!/usr/bin/env python3
"""Validate static metadata for the Minecraft AI Bridge observer pack."""

import json
import pathlib
import re
import sys
import uuid

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "behavior_pack" / "manifest.json"
SCHEMA_DIR = ROOT / "schemas"


def fail(message: str) -> None:
    print(f"FAIL: {message}")
    raise SystemExit(1)


def main() -> None:
    try:
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        fail(f"cannot read manifest: {error}")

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

    for schema_path in SCHEMA_DIR.glob("*.json"):
        try:
            json.loads(schema_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            fail(f"invalid schema JSON in {schema_path.name}: {error}")

    source = entry_path.read_text(encoding="utf-8")
    if re.search(r"\b(fetch|WebSocket|runCommand|setBlockType|spawnEntity)\s*\(", source):
        fail("observer source contains a disallowed network or world-mutation call")

    print("PASS: manifest metadata, UUIDs, entry point, dependency, schemas, and read-only source checks")


if __name__ == "__main__":
    main()
