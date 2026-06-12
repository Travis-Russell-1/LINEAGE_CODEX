# Alex API v1 Notes

Inspected source:

```text
/Users/m4travisrussell/Downloads/api_v1
```

## Current Routes

The API currently registers:

```text
GET /v1/aerospike/sets
GET /v1/aerospike/stats/{id}
GET /v1/aerospike/schema/{id}
```

There is an ingest route stub, but it is commented out:

```go
// r.Get("/v1/ingest/images", handlers.NewEPIngestImages(params, connAero).ServeHTTP)
```

For image ingestion, this should probably become a `POST` route:

```go
r.Post("/v1/ingest/images", handlers.NewEPIngestImages(params, connAero).ServeHTTP)
```

## Intended Image Ingest Shape

`models.APIIngestImage` implies this JSON payload:

```json
{
  "ingest_set": "lineage_images",
  "ingest_tag": "tailoring",
  "image_url": "file:///data_lake/objects/images/ab/hash.jpg",
  "image_context": "{\"full\":\"canonical LINEAGE record\"}",
  "image_width": 1200,
  "image_height": 1600
}
```

However, the Go fields are currently lowercase:

```go
type APIIngestImage struct {
    ingestSet     string `json:"ingest_set"`
    ingestTag     string `json:"ingest_tag"`
    imageURL      string `json:"image_url"`
    imageContext  string `json:"image_context,omitempty"`
    imageWidth    int    `json:"image_width,omitempty"`
    imageHeight   int    `json:"image_height,omitempty"`
}
```

Lowercase fields are unexported in Go, so `encoding/json` cannot populate them. They need to be exported:

```go
type APIIngestImage struct {
    IngestSet    string `json:"ingest_set"`
    IngestTag    string `json:"ingest_tag"`
    ImageURL     string `json:"image_url"`
    ImageContext string `json:"image_context,omitempty"`
    ImageWidth   int    `json:"image_width,omitempty"`
    ImageHeight  int    `json:"image_height,omitempty"`
}
```

## Uploader Behavior

`tools/upload_batch.py` now defaults to JSON mode for this API shape:

```bash
LINEAGE_API_URL="http://alex-server:2120" \
python3 tools/upload_batch.py data_lake/manifests/batch.jsonl
```

Default JSON endpoint:

```text
POST /v1/ingest/images
```

Useful overrides:

```bash
LINEAGE_UPLOAD_MODE=json
LINEAGE_API_PATH=/v1/ingest/images
LINEAGE_INGEST_SET=lineage_images
LINEAGE_INGEST_TAG=ralph-lauren-fw24
```

The older multipart mode still exists for a future API that accepts the actual image binary:

```bash
LINEAGE_UPLOAD_MODE=multipart \
LINEAGE_API_URL="http://alex-server:2120" \
python3 tools/upload_batch.py data_lake/manifests/batch.jsonl
```

