# First Engineering Milestones

This project is ready for implementation, but not yet implemented.

## Milestone 1: Repository Foundation

Create a real service repository with:

- Go module.
- Formatting/linting/test commands.
- Local configuration pattern.
- Docker or compose setup for local dependencies.
- CI test command.
- Structured logging.

## Milestone 2: Image Ingest Service

Implement `POST /v1/ingest/images`.

Minimum behavior:

- Accept metadata and file/source reference.
- Validate required fields.
- Create stable image ID.
- Store raw image or source pointer.
- Write ingest record.
- Return processing status.

## Milestone 3: Embedding Worker

Implement OpenCLIP embedding generation.

Minimum behavior:

- Pull pending image records.
- Load image from object storage/source.
- Generate embedding.
- Store embedding vector or vector reference.
- Mark processing status.

## Milestone 4: Ontology Classification

Implement classification output for:

- Garment.
- Outfit.
- Context.
- Psychological effect.
- Emotional coherence.
- Failure mapping.

Start with deterministic/manual labels if needed. Replace or augment with models later.

## Milestone 5: Search MVP

Implement search over:

- Metadata.
- Ontology labels.
- Embedding similarity.

Return enough explanation metadata to show why results matched.

## Milestone 6: Recommendation MVP

Implement ranking with:

- Visual similarity.
- Psychological effect.
- Emotional coherence.
- Context match.
- Human signal match.
- Taste score.
- Failure penalties.

## Milestone 7: Lookbook Generation

Generate coherent grouped recommendations rather than a flat result list.

