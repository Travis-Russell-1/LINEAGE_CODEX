# Architectural Decisions

## ADR-001: Optimize for judgment, not similarity

Status: accepted from source material.

LINEAGE should not become a plain visual similarity search engine. Embeddings are useful for retrieval, but the product value comes from ontology-backed judgment.

## ADR-002: Treat ontology as the product

Status: accepted from source material.

Infrastructure exists to support ontology classification, ranking, search, and recommendation. The ontology should therefore be versioned, testable, reviewable, and explainable.

## ADR-003: Use Go-oriented service architecture

Status: proposed.

The source material repeatedly names Go as the service language. Initial APIs should therefore be implemented as small Go services unless a specific ML worker requires Python.

## ADR-004: Separate retrieval from ranking

Status: proposed.

OpenCLIP/HNSW should retrieve candidates. The recommendation layer should rank candidates using LINEAGE-specific judgment signals.

## ADR-005: Preserve provenance

Status: proposed.

Every image, embedding, ontology label, and recommendation should preserve source and version metadata. This is essential for debugging and trust.

