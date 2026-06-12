# LINEAGE API

This is the first runnable LINEAGE API scaffold.

## Run

```bash
npm run api
```

Default URL:

```text
http://127.0.0.1:2120
```

## Endpoints

```http
GET /healthz
POST /v1/ingest/images
```

## Ingest Behavior

`POST /v1/ingest/images` accepts the JSON shape produced by `tools/upload_batch.py`:

```json
{
  "ingest_set": "lineage_images",
  "ingest_tag": "tailoring",
  "image_url": "/path/or/source/url.jpg",
  "image_context": "{...full canonical record...}"
}
```

If `image_context.storage_path` points to an existing local object, the API writes the normalized record into `data_lake/records` and appends an API manifest in `data_lake/manifests`.

If the payload only contains a remote/source URL, the API writes it to `data_lake/api_ingest/queued` so `tools/validate_lake.py` remains clean.

