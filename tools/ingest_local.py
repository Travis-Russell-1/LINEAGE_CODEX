#!/usr/bin/env python3
"""Ingest local fashion images into the LINEAGE data lake."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff"}
LAKE_ROOT = Path("data_lake")


def file_hashes(path: Path) -> tuple[str, str, int]:
    md5 = hashlib.md5()
    sha256 = hashlib.sha256()
    size = 0
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            size += len(chunk)
            md5.update(chunk)
            sha256.update(chunk)
    return md5.hexdigest(), sha256.hexdigest(), size


def load_sidecar(path: Path) -> dict[str, Any] | None:
    sidecar = path.with_suffix(".json")
    if not sidecar.exists():
        return None
    with sidecar.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def iter_images(source_dir: Path) -> list[Path]:
    return sorted(
        path
        for path in source_dir.rglob("*")
        if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS
    )


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2, sort_keys=True)
        handle.write("\n")


def ingest_image(path: Path, args: argparse.Namespace) -> dict[str, Any]:
    md5, sha256, size = file_hashes(path)
    extension = path.suffix.lower()
    image_id = md5

    object_path = LAKE_ROOT / "objects" / "images" / md5[:2] / f"{md5}{extension}"
    record_path = LAKE_ROOT / "records" / f"{md5}.json"
    object_path.parent.mkdir(parents=True, exist_ok=True)

    if not object_path.exists():
        shutil.copy2(path, object_path)

    sidecar = load_sidecar(path)
    metadata: dict[str, Any] = {}
    if sidecar is not None:
        metadata["sidecar"] = sidecar

    record = {
        "image_id": image_id,
        "md5": md5,
        "sha256": sha256,
        "storage_path": str(object_path),
        "original_path": str(path.resolve()),
        "bytes": size,
        "extension": extension,
        "ingested_at": datetime.now(timezone.utc).isoformat(),
        "source": {
            "kind": args.source_kind,
            "uri": str(path.resolve()),
            "brand": args.brand,
            "collection": args.collection,
            "season": args.season,
            "source_url": args.source_url,
        },
        "metadata": metadata,
        "ontology": {
            "tags": args.tag,
            "status": "unclassified",
        },
        "embeddings": {
            "status": "pending",
            "models": {},
        },
    }

    write_json(record_path, record)
    return {
        "image_id": image_id,
        "record_path": str(record_path),
        "storage_path": str(object_path),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_dir", type=Path)
    parser.add_argument("--brand")
    parser.add_argument("--collection")
    parser.add_argument("--season")
    parser.add_argument("--source-url")
    parser.add_argument("--source-kind", default="local")
    parser.add_argument("--tag", action="append", default=[])
    args = parser.parse_args()

    if not args.source_dir.exists() or not args.source_dir.is_dir():
        raise SystemExit(f"Source directory does not exist: {args.source_dir}")

    images = iter_images(args.source_dir)
    if not images:
        raise SystemExit(f"No supported images found in: {args.source_dir}")

    manifest_path = LAKE_ROOT / "manifests" / f"batch-{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}.jsonl"
    manifest_path.parent.mkdir(parents=True, exist_ok=True)

    with manifest_path.open("w", encoding="utf-8") as manifest:
        for image_path in images:
            item = ingest_image(image_path, args)
            manifest.write(json.dumps(item, sort_keys=True) + "\n")

    print(f"Ingested {len(images)} images")
    print(f"Manifest: {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

