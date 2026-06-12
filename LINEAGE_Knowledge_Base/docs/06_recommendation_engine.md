# Recommendation Engine

## Ranking Inputs

The v1.0 source material identifies these ranking inputs:

- Visual similarity.
- Psychological effect.
- Emotional coherence.
- Context match.
- Human signal match.
- Taste score.

## Retrieval vs Ranking

The recommendation engine should separate two phases:

1. Candidate retrieval.
2. Judgment ranking.

Candidate retrieval can use OpenCLIP embeddings and metadata filters. Ranking should apply the LINEAGE ontology and taste model.

## Example Ranking Shape

```text
score =
  visual_similarity_weight * visual_similarity
+ psychological_effect_weight * psychological_effect_match
+ emotional_coherence_weight * emotional_coherence
+ context_weight * context_match
+ human_signal_weight * human_signal_match
+ taste_weight * taste_score
- failure_penalty_weight * detected_failure_penalty
```

This is not a final formula. It is a starting contract for discussion and testing.

## What Not To Do

Do not treat nearest-neighbor search as the final recommendation engine.

Nearest-neighbor search finds things that look alike. LINEAGE should recommend things that make better fashion sense.

