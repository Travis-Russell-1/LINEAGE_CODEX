# New Engineer Onboarding

## First Hour

1. Read [../README.md](../README.md).
2. Read [../AGENTS.md](../AGENTS.md).
3. Read [../docs/01_product_overview.md](../docs/01_product_overview.md).
4. Read [../docs/02_system_architecture.md](../docs/02_system_architecture.md).
5. Read [../LINEAGE_MASTER_ONTOLOGY.md](../LINEAGE_MASTER_ONTOLOGY.md).
6. Read [../docs/03_ontology.md](../docs/03_ontology.md).

After this, an engineer should understand that LINEAGE is a judgment and ontology platform, not a generic fashion image search tool.

## First Day

Review:

- [../docs/04_data_pipeline.md](../docs/04_data_pipeline.md)
- [../docs/05_api_contracts.md](../docs/05_api_contracts.md)
- [../docs/06_recommendation_engine.md](../docs/06_recommendation_engine.md)
- [../implementation/first_engineering_milestones.md](first_engineering_milestones.md)
- [../implementation/service_breakdown.md](service_breakdown.md)

Then choose the first implementation milestone: repository foundation or image ingest.

## Questions To Ask Before Coding

- What is the first user-facing product surface?
- Who owns ontology label review?
- What image sources are legally approved?
- Should OpenCLIP processing run synchronously, as a worker, or as a batch job?
- What is the first production storage target?
- Should the initial API be public, internal, or partner-only?

## First Pull Request

A good first PR would be one of:

- Scaffold the Go service repository.
- Define OpenAPI schemas for the five planned endpoints.
- Implement `POST /v1/ingest/images` with in-memory storage.
- Define Aerospike record schemas for images, embeddings, and ontology tags.
- Create a small fixture set for ontology classification tests.
