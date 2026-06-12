# System Architecture

## High-Level Flow

```text
Image
-> Ingest Service
-> Object Storage
-> OpenCLIP Embedding
-> Ontology Classification
-> Aerospike Records
-> Search
-> Recommendation
-> Lookbook Generation
```

## Service Map

Proposed services:

- `image-ingest` - accepts image submissions, validates metadata, writes raw images to object storage, and records provenance.
- `embedding-svc` - generates OpenCLIP embeddings for stored images.
- `ontology-svc` - classifies images into LINEAGE ontology signals.
- `search-svc` - exposes retrieval over embeddings, metadata, and ontology tags.
- `recommendation-svc` - ranks candidates using similarity plus judgment signals.
- `lookbook-svc` - assembles coherent lookbooks from ranked recommendations.

## Storage Responsibilities

Object storage:

- Original image files.
- Generated thumbnails or transforms.
- Optional intermediate model artifacts.

Aerospike:

- Image metadata.
- Embedding identifiers.
- Ontology tags.
- Search-facing denormalized records.
- Recommendation cache records.

Vector index:

- OpenCLIP embedding vectors.
- HNSW index for approximate nearest-neighbor retrieval.

## Architectural Principle

Embeddings retrieve candidates. Ontology and judgment rank them.

That distinction matters. A pure embedding search system will drift toward "looks like this." LINEAGE should move toward "works for this person, in this context, with this intended signal."

