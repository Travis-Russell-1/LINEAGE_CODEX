#!/usr/bin/env python3
"""Upload a LINEAGE manifest to Alex's API."""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import uuid
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def build_ingest_image_payload(record: dict, ingest_set: str, ingest_tag: str | None) -> dict:
    sidecar = record.get("metadata", {}).get("sidecar", {})
    width = sidecar.get("image_width") or sidecar.get("width")
    height = sidecar.get("image_height") or sidecar.get("height")

    payload = {
        "ingest_set": ingest_set,
        "ingest_tag": ingest_tag or ",".join(record.get("ontology", {}).get("tags", [])),
        "image_url": record.get("source", {}).get("source_url") or record.get("source", {}).get("uri"),
        "image_context": json.dumps(record, sort_keys=True),
    }
    if width:
        payload["image_width"] = int(width)
    if height:
        payload["image_height"] = int(height)
    return payload


def encode_multipart(fields: dict[str, str], files: dict[str, Path]) -> tuple[bytes, str]:
    boundary = f"lineage-{uuid.uuid4().hex}"
    body = bytearray()

    for name, value in fields.items():
        body.extend(f"--{boundary}\r\n".encode())
        body.extend(f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode())
        body.extend(value.encode("utf-8"))
        body.extend(b"\r\n")

    for name, path in files.items():
        content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        body.extend(f"--{boundary}\r\n".encode())
        body.extend(
            f'Content-Disposition: form-data; name="{name}"; filename="{path.name}"\r\n'.encode()
        )
        body.extend(f"Content-Type: {content_type}\r\n\r\n".encode())
        body.extend(path.read_bytes())
        body.extend(b"\r\n")

    body.extend(f"--{boundary}--\r\n".encode())
    return bytes(body), f"multipart/form-data; boundary={boundary}"


def post_json(api_url: str, api_path: str, token: str | None, payload: dict) -> tuple[int, str]:
    url = api_url.rstrip("/") + "/" + api_path.strip("/")
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    request = Request(
        url,
        data=json.dumps(payload, sort_keys=True).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urlopen(request, timeout=60) as response:
        return response.status, response.read().decode("utf-8", errors="replace")


def post_multipart_record(api_url: str, api_path: str, token: str | None, record: dict) -> tuple[int, str]:
    image_path = Path(record["storage_path"])
    if not image_path.exists():
        raise FileNotFoundError(f"Missing image object: {image_path}")

    body, content_type = encode_multipart(
        fields={"record": json.dumps(record, sort_keys=True)},
        files={"image": image_path},
    )

    url = api_url.rstrip("/") + "/" + api_path.strip("/")
    headers = {
        "Content-Type": content_type,
        "Accept": "application/json",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    request = Request(url, data=body, headers=headers, method="POST")
    with urlopen(request, timeout=60) as response:
        return response.status, response.read().decode("utf-8", errors="replace")


def iter_manifest(path: Path):
    with path.open("r", encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, start=1):
            line = line.strip()
            if not line:
                continue
            item = json.loads(line)
            record_path = Path(item["record_path"])
            with record_path.open("r", encoding="utf-8") as record_handle:
                yield line_number, json.load(record_handle)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument(
        "--mode",
        choices=("json", "multipart"),
        default=os.environ.get("LINEAGE_UPLOAD_MODE", "json"),
        help="json matches Alex's current APIIngestImage shape; multipart sends image binary plus full record",
    )
    parser.add_argument(
        "--ingest-set",
        default=os.environ.get("LINEAGE_INGEST_SET", "lineage_images"),
        help="Value for JSON payload ingest_set",
    )
    parser.add_argument(
        "--ingest-tag",
        default=os.environ.get("LINEAGE_INGEST_TAG"),
        help="Value for JSON payload ingest_tag; defaults to ontology tags joined by comma",
    )
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    api_url = os.environ.get("LINEAGE_API_URL")
    default_path = "/v1/ingest/images" if args.mode == "json" else "/v1/images/ingest"
    api_path = os.environ.get("LINEAGE_API_PATH", default_path)
    token = os.environ.get("LINEAGE_API_TOKEN")

    if not args.manifest.exists():
        raise SystemExit(f"Manifest does not exist: {args.manifest}")
    if not args.dry_run and not api_url:
        raise SystemExit("Set LINEAGE_API_URL or use --dry-run")

    uploaded = 0
    for line_number, record in iter_manifest(args.manifest):
        payload = build_ingest_image_payload(record, args.ingest_set, args.ingest_tag)
        if args.dry_run:
            if args.mode == "json":
                print(f"DRY RUN line={line_number} image_id={record['image_id']} payload={json.dumps(payload, sort_keys=True)}")
            else:
                print(f"DRY RUN line={line_number} image_id={record['image_id']} path={record['storage_path']}")
            continue
        try:
            if args.mode == "json":
                status, response = post_json(api_url, api_path, token, payload)
            else:
                status, response = post_multipart_record(api_url, api_path, token, record)
        except HTTPError as error:
            body = error.read().decode("utf-8", errors="replace")
            raise SystemExit(f"Upload failed for {record['image_id']}: HTTP {error.code}: {body}") from error
        except URLError as error:
            raise SystemExit(f"Upload failed for {record['image_id']}: {error}") from error
        print(f"Uploaded {record['image_id']} status={status} response={response[:200]}")
        uploaded += 1

    if args.dry_run:
        print("Dry run complete")
    else:
        print(f"Uploaded {uploaded} records")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
