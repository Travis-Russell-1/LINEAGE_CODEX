# Open Questions

## Product

- Is the first product an API, internal dashboard, stylist tool, or consumer-facing app?
- What is the first narrow use case where LINEAGE must be excellent?
- What does a successful recommendation feel like to the user?

## Ontology

- Who can edit ontology labels?
- How are labels versioned?
- Which labels are model-generated, human-reviewed, or rule-derived?
- How should contradictory labels be represented?

## Data

- Which image sources are approved for ingestion?
- What rights metadata is required?
- What is the minimum acceptable quality for images?
- How will duplicate images be detected?

## Infrastructure

- Is RustFS required, or can S3-compatible object storage stand in?
- Where will embeddings live: Aerospike, a vector database, files, or a dedicated index service?
- How will HNSW indexes be rebuilt and versioned?

## API

- What authentication model should the first API use?
- Should embed/classify endpoints be public, internal, or worker-only?
- What error model should be standardized?
- Does `/v1/recommendations` replace or alias `/v1/recommend`?

