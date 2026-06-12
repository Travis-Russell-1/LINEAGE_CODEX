# Data Pipeline

## Target

The early data target is 100,000+ tagged fashion images.

## Candidate Sources

Source material mentions:

- Vogue and fashion editorial imagery.
- YouTube or video-derived frames.
- Brand/lookbook images.
- Curated fashion datasets.

## Pipeline

```text
Acquire images
-> Normalize files and metadata
-> Store originals in object storage
-> Generate embeddings with OpenCLIP
-> Classify ontology signals
-> Store metadata and tags in Aerospike
-> Expose search and recommendation APIs
```

## Ingest Metadata

Minimum useful fields:

- Source URL or source identifier.
- Rights/licensing status.
- Brand, if known.
- Category, if known.
- Color, if known.
- Silhouette, if known.
- Person/context notes, if known.
- Acquisition timestamp.
- Processing status.

## Data Quality Requirements

The corpus should be optimized for judgment coverage, not only volume.

Track whether the corpus spans:

- Formalwear.
- Casualwear.
- Streetwear.
- Workwear.
- Luxury.
- Everyday basics.
- Different body types.
- Different contexts.
- Good examples and failure examples.

## Open Question

The source material does not yet define a rights-safe acquisition policy. This should be resolved before production-scale ingestion.

