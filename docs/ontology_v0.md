# Ontology v0

Ontology v0 turns the LINEAGE master ontology into a machine-readable starting point.

The goal is not final fashion intelligence. The goal is to make the judgment framework computable, versioned, and testable.

## Files

Seed taxonomies:

- `ontology/human_signal_model.json`
- `ontology/garment_ontology.json`
- `ontology/outfit_ontology.json`
- `ontology/style_taxonomy.json`
- `ontology/psychological_effects.json`
- `ontology/emotional_coherence.json`
- `ontology/context_engine.json`
- `ontology/failure_mapping.json`
- `ontology/scoring_framework.json`

Schema:

- `schemas/ontology_classification.schema.json`

Example:

- `examples/ontology_classification.example.json`

## Version

All seed files use:

```text
ontology-v0
```

Future classification services should write this value into every classification output.

## Classification Contract

A classified record should include:

- Style family.
- Human signal assumptions.
- Garment-level attributes.
- Outfit-level attributes.
- Psychological effect scores.
- Emotional coherence score.
- Context match score.
- Failure mappings.
- Component scoring.
- Final score.
- Confidence.

## Next Engineering Step

Build `POST /v1/classify`.

For v0, this can be deterministic and rule-based. It should read the seed taxonomies, write a classification object shaped by `schemas/ontology_classification.schema.json`, and attach it to the image record.

