# API Contracts

The source material defines the intended API surface, but not full request/response schemas.

## Planned Endpoints

```http
POST /v1/ingest/images
POST /v1/embed
POST /v1/classify
GET /v1/search
GET /v1/recommendations
```

Earlier material used `GET /v1/recommend`; v1.0 uses `GET /v1/recommendations`. Prefer the v1.0 form unless compatibility requires both.

## Endpoint Intent

### POST /v1/ingest/images

Accept image metadata and either an uploaded file reference or source URL. Create an image record and schedule processing.

### POST /v1/embed

Generate or refresh an embedding for an image. This may be an internal worker endpoint rather than a public API.

### POST /v1/classify

Run ontology classification over an image, outfit, or candidate record.

### GET /v1/search

Retrieve images or outfits by text query, metadata filters, embedding similarity, ontology signals, or mixed criteria.

### GET /v1/recommendations

Return ranked recommendations using visual similarity, psychological effect, emotional coherence, context match, human signal match, and taste score.

## Example Object

See [../examples/sample_fashion_record.json](../examples/sample_fashion_record.json).

## Missing Work

Before implementation, define:

- Authentication and authorization.
- Request schemas.
- Response schemas.
- Error model.
- Pagination.
- Idempotency behavior for ingest.
- Background job model.
- Rate limits.
- Versioning strategy.

