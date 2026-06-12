# LINEAGE Knowledge Base

LINEAGE is a fashion intelligence platform that turns visual fashion data into structured taste intelligence.

This repository is the canonical onboarding packet for engineers, product collaborators, and AI coding agents. It consolidates the original Codex scaffold, the v0.2 founder repository, and the v1.0 operating manual into one readable source of truth.

## Start Here

Read these in order:

1. [docs/01_product_overview.md](docs/01_product_overview.md)
2. [docs/02_system_architecture.md](docs/02_system_architecture.md)
3. [LINEAGE_MASTER_ONTOLOGY.md](LINEAGE_MASTER_ONTOLOGY.md)
4. [docs/03_ontology.md](docs/03_ontology.md)
5. [docs/04_data_pipeline.md](docs/04_data_pipeline.md)
6. [docs/05_api_contracts.md](docs/05_api_contracts.md)
7. [implementation/first_engineering_milestones.md](implementation/first_engineering_milestones.md)

## The One-Sentence Version

LINEAGE is not a shopping app, mood board, or product search engine. It is a judgment layer for clothing: a system that understands fit, proportion, context, emotional coherence, psychological effect, and taste.

## Core Thesis

Most fashion systems understand products.

LINEAGE understands judgment.

The ontology service is the product. Everything else is infrastructure.

## Current Status

The available LINEAGE materials are documentation and architecture scaffolds, not a runnable LINEAGE application. The project has:

- A clear product thesis.
- A proposed Go/Lua/Aerospike/RustFS/OpenCLIP/HNSW stack.
- A high-level API surface.
- Initial ontology domains.
- Data acquisition and embedding pipeline direction.
- Recommendation ranking inputs.

The project does not yet have:

- A LINEAGE ingest service implementation.
- A LINEAGE ontology/classification service.
- OpenCLIP embedding worker code.
- Aerospike schema migration tooling.
- Search or recommendation service code.
- Lookbook generation implementation.

There is an adjacent `api_v1` Go project in the workspace, but it appears to be a Speedrun/VODVault backend with Aerospike patterns, not LINEAGE product code. Treat it as a possible Go/Aerospike reference, not as the canonical LINEAGE implementation.

## Repository Map

- `docs/` - product, architecture, ontology, data, API, recommendation, infrastructure, and roadmap docs.
- `LINEAGE_MASTER_ONTOLOGY.md` - canonical signal, scoring, and ontology doctrine.
- `implementation/` - engineering handoff, first milestones, and service breakdown.
- `reference/` - glossary, source material index, and architectural decisions.
- `examples/` - example payloads and schemas.
- `source_materials/` - notes about the original ZIP archives used to build this knowledge base.

## Build Priority

1. Ontology
2. Data
3. Search
4. Recommendation
5. Lookbooks
