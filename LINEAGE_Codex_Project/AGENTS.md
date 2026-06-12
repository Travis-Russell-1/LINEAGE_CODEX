# LINEAGE

Mission: Build the world's best fashion intelligence and taste engine.

Core Principle:
Do not optimize for similarity.
Optimize for judgment.

Technology:
- Go
- Lua
- Aerospike
- RustFS
- OpenCLIP
- HNSW

Primary Data Flow:
Image -> OpenCLIP -> Embedding -> Ontology -> Aerospike -> Search -> Recommendation -> Lookbook

Current Priority:
1. Image ingestion
2. OpenCLIP embeddings
3. Ontology tagging
4. Search MVP
5. Lookbook generation

The ontology service is the product.
Everything else is infrastructure.
