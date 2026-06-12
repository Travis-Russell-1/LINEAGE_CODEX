#!/usr/bin/env python3
"""Validate LINEAGE ontology seed files and example classification JSON."""

from __future__ import annotations

import json
from pathlib import Path


ROOT = Path(".")
ONTOLOGY_DIR = ROOT / "ontology"
SCHEMA_PATH = ROOT / "schemas" / "ontology_classification.schema.json"
EXAMPLE_PATH = ROOT / "examples" / "ontology_classification.example.json"
EXPECTED_VERSION = "ontology-v0"


REQUIRED_ONTOLOGY_FILES = [
    "human_signal_model.json",
    "garment_ontology.json",
    "outfit_ontology.json",
    "style_taxonomy.json",
    "psychological_effects.json",
    "emotional_coherence.json",
    "context_engine.json",
    "failure_mapping.json",
    "scoring_framework.json",
]


def load_json(path: Path) -> dict:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def validate_score(value: object, label: str, errors: list[str], minimum: float = 0, maximum: float = 10) -> None:
    if not isinstance(value, (int, float)):
        errors.append(f"{label}: expected number")
        return
    if value < minimum or value > maximum:
        errors.append(f"{label}: expected {minimum}..{maximum}, got {value}")


def main() -> int:
    errors: list[str] = []

    for file_name in REQUIRED_ONTOLOGY_FILES:
        path = ONTOLOGY_DIR / file_name
        if not path.exists():
            errors.append(f"missing {path}")
            continue
        try:
            data = load_json(path)
        except json.JSONDecodeError as error:
            errors.append(f"{path}: invalid JSON: {error}")
            continue
        if data.get("version") != EXPECTED_VERSION:
            errors.append(f"{path}: expected version {EXPECTED_VERSION}")

    try:
        schema = load_json(SCHEMA_PATH)
    except (FileNotFoundError, json.JSONDecodeError) as error:
        errors.append(f"{SCHEMA_PATH}: {error}")
        schema = {}

    try:
        example = load_json(EXAMPLE_PATH)
    except (FileNotFoundError, json.JSONDecodeError) as error:
        errors.append(f"{EXAMPLE_PATH}: {error}")
        example = {}

    for key in schema.get("required", []):
        if key not in example:
            errors.append(f"{EXAMPLE_PATH}: missing required field {key}")

    if example:
        if example.get("ontology_version") != EXPECTED_VERSION:
            errors.append(f"{EXAMPLE_PATH}: expected ontology_version {EXPECTED_VERSION}")

        for effect, value in example.get("psychological_effect", {}).items():
            validate_score(value, f"psychological_effect.{effect}", errors, 1, 10)

        validate_score(
            example.get("emotional_coherence", {}).get("score"),
            "emotional_coherence.score",
            errors,
            1,
            10,
        )
        validate_score(example.get("context_match", {}).get("score"), "context_match.score", errors, 1, 10)
        validate_score(example.get("scoring", {}).get("final_score"), "scoring.final_score", errors, 0, 10)
        validate_score(example.get("scoring", {}).get("confidence"), "scoring.confidence", errors, 0, 1)

        style_ids = {item["id"] for item in load_json(ONTOLOGY_DIR / "style_taxonomy.json").get("styles", [])}
        if example.get("style_family") not in style_ids:
            errors.append(f"{EXAMPLE_PATH}: style_family is not in ontology/style_taxonomy.json")

    if errors:
        for error in errors:
            print(f"ERROR {error}")
        return 1

    print(f"OK ontology_files={len(REQUIRED_ONTOLOGY_FILES)} example={EXAMPLE_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

