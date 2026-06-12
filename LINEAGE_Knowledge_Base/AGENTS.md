# LINEAGE Agent Instructions

Mission: build the operating system for taste.

Core principle: optimize for judgment, not similarity.

North Star: become the decision layer between identity and clothing.

## Product Boundary

LINEAGE is not:

- A retailer.
- A Pinterest clone.
- A generic image similarity engine.
- A trend scraper.

LINEAGE is:

- A fashion intelligence platform.
- A structured taste engine.
- An ontology-driven recommendation system.
- A way to turn visual fashion data into machine-understandable judgment.

## Technical Direction

Preferred stack from the source material:

- Go for service APIs and core backend behavior.
- Lua for Aerospike-side logic where appropriate.
- Aerospike for low-latency metadata, vector IDs, and search-facing records.
- RustFS or compatible object storage for image assets.
- OpenCLIP for image embeddings.
- HNSW for approximate nearest-neighbor retrieval.

## Engineering Rules

- Make ontology decisions explicit and testable.
- Do not collapse LINEAGE into visual similarity search.
- Keep raw embeddings separate from interpreted taste signals.
- Preserve provenance for every image, embedding, tag, and ontology classification.
- Prefer small services with clear contracts over a monolith of hidden inference logic.
- Document every scoring/ranking input before tuning it.
- Treat placeholder docs as prompts, not finished specifications.

