# API Examples

## Ingest Image

```http
POST /v1/ingest/images
Content-Type: application/json
```

```json
{
  "source_url": "https://example.com/lookbook/image.jpg",
  "brand": "Ralph Lauren",
  "category": "sport coat",
  "rights_status": "unknown",
  "metadata": {
    "color": "camel",
    "silhouette": "tailored"
  }
}
```

## Search

```http
GET /v1/search?q=camel%20tailored%20authority
```

Expected future behavior:

- Retrieve candidates using metadata and embeddings.
- Include ontology labels in results.
- Include an explanation of why each result matched.

## Recommendations

```http
GET /v1/recommendations?context=business_dinner&effect=authority
```

Expected future behavior:

- Rank candidates by visual similarity, psychological effect, emotional coherence, context match, human signal match, and taste score.

