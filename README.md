# LINEAGE Data Lake

Local-first image and metadata lake for feeding Alex's LINEAGE database through an API.

This repository is the staging layer between scraped fashion imagery and the database/vector pipeline. It stores every image by content hash, writes one canonical JSON record per image, and produces JSONL manifests that can be uploaded in batches.

## Layout

```text
data_lake/
  objects/
    images/
      ab/
        <md5>.jpg
  records/
    <md5>.json
  manifests/
    batch-YYYYMMDD-HHMMSS.jsonl
  quarantine/
```

## Canonical Record

Each ingested image gets a record like:

```json
{
  "image_id": "md5hash",
  "md5": "md5hash",
  "sha256": "sha256hash",
  "storage_path": "data_lake/objects/images/ab/md5hash.jpg",
  "original_path": "/path/to/source.jpg",
  "bytes": 123456,
  "extension": ".jpg",
  "source": {
    "kind": "local",
    "uri": "/path/to/source.jpg",
    "brand": "Ralph Lauren",
    "collection": "FW24"
  },
  "metadata": {},
  "ontology": {
    "tags": [],
    "status": "unclassified"
  },
  "embeddings": {
    "status": "pending"
  }
}
```

## Quick Start

Install scraper dependencies:

```bash
npm install
```

Scrape Vogue archive metadata:

```bash
LINEAGE_API_ENDPOINT="http://localhost:2120/v1/ingest/images" npm run scrape:vogue
```

To scrape without posting to the API:

```bash
LINEAGE_POST_TO_API=0 npm run scrape:vogue
```

Run the local real-time CRM:

```bash
npm run crm
```

Then open:

```text
http://localhost:4173
```

Ingest images from a folder:

```bash
python3 tools/ingest_local.py /path/to/images --brand "Ralph Lauren" --collection "FW24"
```

Validate the lake:

```bash
python3 tools/validate_lake.py
```

Validate Ontology v0:

```bash
npm run validate:ontology
```

Ontology v0 lives in:

- `docs/ontology_v0.md`
- `ontology/`
- `schemas/ontology_classification.schema.json`
- `examples/ontology_classification.example.json`

Upload a manifest to Alex's API:

```bash
LINEAGE_API_URL="http://alex-server:8080" \
LINEAGE_API_TOKEN="token-if-needed" \
python3 tools/upload_batch.py data_lake/manifests/batch-YYYYMMDD-HHMMSS.jsonl
```

By default, uploads use the JSON shape implied by Alex's current `api_v1` source and post to:

```text
POST /v1/ingest/images
```

The JSON payload contains:

```json
{
  "ingest_set": "lineage_images",
  "ingest_tag": "tailoring",
  "image_url": "/path/or/source/url.jpg",
  "image_context": "{...full canonical record...}"
}
```

Multipart upload mode is also available for a future API that accepts image binaries:

```bash
LINEAGE_UPLOAD_MODE="multipart" \
LINEAGE_API_URL="http://alex-server:8080" \
python3 tools/upload_batch.py data_lake/manifests/batch-YYYYMMDD-HHMMSS.jsonl
```

Multipart mode posts to:

```text
POST /v1/images/ingest
```

Override it with:

```bash
LINEAGE_API_PATH="/your/api/path"
```

## Sidecar JSON

If an image has a JSON file with the same basename, the ingester merges it into `metadata.sidecar`.

Example:

```text
look_001.jpg
look_001.json
```

## Scraper Output

`scrapers/vogue_archive_playwright.js` writes:

- `downloads/vogue_menswear_metadata/menswear_ingest_payload.json`
- timestamped payload backups
- LINEAGE sidecar JSON with source, metadata, ontology, and embedding status

Useful environment variables:

```bash
LINEAGE_API_ENDPOINT="http://localhost:2120/v1/ingest/images"
LINEAGE_POST_TO_API=0
LINEAGE_MAX_IMAGES=5000
LINEAGE_SCROLL_ROUNDS=20
LINEAGE_MANUAL_FILTER_MS=25000
LINEAGE_INGEST_SET=lineage
LINEAGE_INGEST_TAG=vogue_menswear_archive
HEADLESS=1
```

## CRM

`crm/server.js` runs a local clienteling CRM for collecting styling-relevant client data.

It stores records in:

```text
crm_data/clients.json
crm_data/events.jsonl
```

The CRM captures:

- contact and consent status
- follow-up status and next action
- physical surface and geometry notes
- Visual Contrast Index
- style archetypes and Visual Character Index
- brand preferences, avoided items, measurements, and timeline notes
- client/reference image uploads with browser-side visual analysis

Open dashboards update in real time through Server-Sent Events.

Image uploads are stored under:

```text
crm_data/images/<client_id>/<image_md5>.<ext>
```

The browser extracts a first-pass image intelligence record before upload:

- dimensions
- dominant palette swatches
- brightness class
- warm/cool/neutral temperature
- low/medium/high contrast estimate
- MD5/SHA256 hashes on the server

This is intentionally lightweight. It gives the CRM a useful intake layer now, while leaving room to replace or enrich `browser_canvas_v1` with OpenCLIP, DINOv2, skin/pose models, or Alex's embedding pipeline later.

## API Payload

In JSON mode, `tools/upload_batch.py` sends records matching Alex's intended ingest shape:

```json
{
  "ingest_set": "lineage_images",
  "ingest_tag": "tailoring",
  "image_url": "/path/or/source/url.jpg",
  "image_context": "{...full canonical record...}"
}
```

In multipart mode, it sends:

- `image`: binary image file
- `record`: canonical JSON record

This keeps the lake independent from the database implementation while giving Alex's API all the information needed to store the object, metadata, embeddings status, and ontology status.
