#!/usr/bin/env python3
"""Validate LINEAGE data lake records and manifests."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


LAKE_ROOT = Path("data_lake")


def md5_file(path: Path) -> str:
    digest = hashlib.md5()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def validate_records() -> list[str]:
    errors: list[str] = []
    for record_path in sorted((LAKE_ROOT / "records").glob("*.json")):
        with record_path.open("r", encoding="utf-8") as handle:
            record = json.load(handle)

        image_id = record.get("image_id")
        storage_path = Path(record.get("storage_path", ""))
        if not image_id:
            errors.append(f"{record_path}: missing image_id")
            continue
        if image_id != record.get("md5"):
            errors.append(f"{record_path}: image_id does not match md5")
        if not storage_path.exists():
            errors.append(f"{record_path}: missing storage object {storage_path}")
            continue
        actual_md5 = md5_file(storage_path)
        if actual_md5 != record.get("md5"):
            errors.append(f"{record_path}: md5 mismatch object={actual_md5} record={record.get('md5')}")
    return errors


def validate_manifests() -> list[str]:
    errors: list[str] = []
    for manifest_path in sorted((LAKE_ROOT / "manifests").glob("*.jsonl")):
        with manifest_path.open("r", encoding="utf-8") as handle:
            for line_number, line in enumerate(handle, start=1):
                if not line.strip():
                    continue
                item = json.loads(line)
                for key in ("image_id", "record_path", "storage_path"):
                    if key not in item:
                        errors.append(f"{manifest_path}:{line_number}: missing {key}")
                if "record_path" in item and not Path(item["record_path"]).exists():
                    errors.append(f"{manifest_path}:{line_number}: missing record {item['record_path']}")
                if "storage_path" in item and not Path(item["storage_path"]).exists():
                    errors.append(f"{manifest_path}:{line_number}: missing image {item['storage_path']}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args()

    errors = validate_records() + validate_manifests()
    if errors:
        for error in errors:
            print(f"ERROR {error}")
        return 1

    records = len(list((LAKE_ROOT / "records").glob("*.json")))
    manifests = len(list((LAKE_ROOT / "manifests").glob("*.jsonl")))
    print(f"OK records={records} manifests={manifests}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

