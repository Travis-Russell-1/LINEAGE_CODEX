# Infrastructure

## Preferred Stack

The source materials repeatedly point to:

- Go.
- Lua.
- Aerospike.
- RustFS.
- OpenCLIP.
- HNSW.

## Aerospike Role

Aerospike is proposed for low-latency records around:

- Image metadata.
- Embedding IDs.
- Ontology tags.
- Search records.
- Recommendation caches.

## RustFS/Object Storage Role

Object storage should hold:

- Original image assets.
- Derived image assets.
- Optional batch-processing artifacts.

## OpenCLIP Role

OpenCLIP should turn image assets into embedding vectors.

The embedding should be treated as a retrieval primitive, not a complete style judgment.

## HNSW Role

HNSW should power approximate nearest-neighbor search over image embeddings.

## Existing Go Reference

The workspace includes an `api_v1` Go project with Aerospike handlers and service tests. Its `AGENTS.md` identifies it as Speedrun/VODVault backend work, not LINEAGE. Use it only as a possible reference for Go/Aerospike structure.

