# Service Breakdown

## image-ingest

Owns:

- Image submission.
- Source provenance.
- Raw metadata.
- Object storage writes.
- Processing queue state.

## embedding-svc

Owns:

- OpenCLIP model loading.
- Embedding generation.
- Vector storage/index write.
- Embedding versioning.

## ontology-svc

Owns:

- Style signal classification.
- Psychological effect classification.
- Emotional coherence scoring.
- Failure mapping.
- Ontology versioning.

## search-svc

Owns:

- Query parsing.
- Metadata filters.
- Vector retrieval.
- Candidate explanation.

## recommendation-svc

Owns:

- Candidate ranking.
- User/context inputs.
- Taste score computation.
- Ranking explanations.

## lookbook-svc

Owns:

- Grouped recommendations.
- Coherence across a set.
- Output templates.
- Export format.

