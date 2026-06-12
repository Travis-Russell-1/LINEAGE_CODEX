# LINEAGE Master Ontology

This is the most important document in the LINEAGE repository.

If LINEAGE becomes a venture-scale company, the master ontology becomes the intellectual center of the business: the shared language that lets engineers, stylists, models, product teams, and customers reason about taste without collapsing it into generic image similarity.

## 1. Philosophy

Fashion is not clothing.

Fashion is signal transmission.

Every garment communicates:

- Status.
- Tribe.
- Competence.
- Authority.
- Attractiveness.
- Creativity.
- Trust.

LINEAGE does not classify clothes.

LINEAGE classifies signals.

That distinction matters.

Most fashion software asks: what product is this?

LINEAGE asks: what does this communicate, on whom, in which context, and with what degree of coherence?

## 2. Human Signal Model

Before clothing is evaluated, the human surface must be understood.

The same garment can produce different results on different people. LINEAGE should never assume that a garment has one universal score.

### Human Surface Variables

Skin tone:

- Cool.
- Warm.
- Neutral.
- Olive.
- Deep.

Hair:

- Light.
- Medium.
- Dark.
- Silver.

Eyes:

- Blue.
- Green.
- Hazel.
- Brown.
- Dark brown.

Contrast level:

- Low.
- Medium.
- High.

### Example

Garment: Loro Piana camel coat.

Human match scores:

- Low contrast human: 9.2.
- High contrast human: 7.8.

Same coat. Different score.

The ontology must preserve this principle everywhere: fashion judgment depends on the relationship between garment, person, and context.

## 3. Garment Ontology

Every garment receives structured classification.

A garment is not only a category. It has formality, structure, visual noise, gender signal, social signal, and contextual range.

### Example: Polo Shirt

```yaml
category: Knitwear
subcategory: Polo
formality: 3
structure: Soft
visual_noise: Low
masculinity: Medium
authority: Medium
approachability: High
```

### Example: Sport Coat

```yaml
category: Tailoring
subcategory: Sport Coat
formality: 7
structure: High
visual_noise: Medium
authority: High
approachability: Medium
status: High
```

### Core Garment Attributes

- Category.
- Subcategory.
- Formality.
- Structure.
- Visual noise.
- Masculinity/femininity signal.
- Authority.
- Approachability.
- Status.
- Seasonality.
- Material.
- Texture.
- Color.
- Pattern.
- Silhouette.
- Drape.

## 4. Outfit Ontology

Individual pieces do not matter in isolation.

Relationships matter.

Humans perceive wholes, not components.

### Example

Input:

- Navy polo.
- White trouser.
- Brown suede loafer.

Output:

- Resort Ivy.

Not:

- Polo.
- Trouser.
- Loafer.

The outfit ontology should classify emergent meaning: the signal created by the combination.

### Outfit-Level Attributes

- Overall style family.
- Formality range.
- Coherence score.
- Dominant social signal.
- Color hierarchy.
- Texture balance.
- Energy of fit.
- Context fit.
- Failure modes.

## 5. Style Ontology

Style categories are not rigid boxes. They are signal clusters.

Current style taxonomy:

- Classic.
- Classic Gentleman.
- Old Money.
- Polished Intellectual.
- Contemporary.
- Minimalist.
- Neo-Ivy.
- Quiet Luxury.
- Dark Academia.
- Casual.
- Golden Retriever.
- Rugged.
- Outdoorsman.
- Experimental.
- Avant Garde.
- Fashion Forward.
- Artistic.

Each style category should eventually define:

- Signature garments.
- Color palette.
- Texture profile.
- Fit profile.
- Formality range.
- Psychological effect.
- Context range.
- Failure modes.

## 6. Psychological Effect Engine

The psychological effect engine is one of the strongest LINEAGE ideas.

It answers: what does this outfit make the wearer seem like?

Core outputs:

- Authority.
- Trust.
- Warmth.
- Status.
- Attraction.
- Competence.
- Sophistication.

### Example: Navy Suit

```yaml
authority: 9
trust: 8
warmth: 4
status: 8
```

### Example: Cream Linen Suit

```yaml
authority: 6
trust: 8
warmth: 9
status: 7
```

Both can be good. They communicate different things.

## 7. Emotional Coherence Engine

The emotional coherence engine asks: do all garments tell the same story?

This may become one of LINEAGE's most differentiated systems.

### Example: Coherent Outfit

Input:

- Navy blazer.
- Grey trouser.
- Penny loafer.

Story:

- Executive.

Coherence:

- 9.5.

### Example: Conflicted Outfit

Input:

- Executive blazer.
- Beach trouser.
- Combat boot.

Stories:

- Executive.
- Resort.
- Aggression.

Coherence:

- 3.2.

The system should allow intentional contrast, but it must distinguish intentional tension from accidental confusion.

## 8. Context Engine

An outfit can be good and still be wrong.

Context determines whether a signal lands.

### Example

Garment: Brunello cashmere coat.

Strong context:

- NYC winter.

Weak context:

- Florida summer.

Context dimensions:

- Season.
- Weather.
- Venue.
- Geography.
- Audience.
- Time of day.
- Event formality.
- Cultural environment.
- User objective.

## 9. Failure Mapping System

Failure mapping lets LINEAGE explain why something does not work.

This is central to making the system useful rather than merely descriptive.

### Fit Failure

- Length.
- Width.
- Drape.
- Scale.
- Proportion.

### Signal Failure

- Too much status.
- Too little authority.
- Visual confusion.
- Wrong tribe signal.
- Unclear intention.

### Context Failure

- Wrong season.
- Wrong venue.
- Wrong audience.
- Wrong formality.
- Wrong climate.

The product should eventually explain failures in plain language while preserving machine-readable tags underneath.

## 10. Recommendation Logic

LINEAGE recommendations should be judgment-based, not similarity-only.

The retrieval system can find visually related candidates. The recommendation system must decide what actually works.

Inputs:

- Visual similarity.
- Human match.
- Psychological match.
- Emotional coherence.
- Context match.
- Taste score.
- Failure penalty.

Eventually:

```text
Final Score =
  Visual Similarity
+ Human Match
+ Psychological Match
+ Emotional Coherence
+ Context Match
+ Taste Score
- Failure Penalty
```

That equation is where LINEAGE stops being a fashion search engine and becomes a judgment engine.

## 11. Taxonomies

Taxonomies are controlled vocabularies. They make judgment computable.

### Energy of Fit

Energy of fit is pure LINEAGE.

Scale:

- 1 = Passive.
- 5 = Controlled.
- 10 = Aggressive.

Examples:

- Purple Label: 4-6.
- Tom Ford: 7-9.
- Rick Owens: 8-10.

### Color Hierarchy

Each outfit gets:

- Primary.
- Secondary.
- Accent.

Example:

- Primary: Camel.
- Secondary: Cream.
- Accent: Burgundy.

Humans do not consciously think this way. Stylists do. LINEAGE should.

### Texture Balance

Texture balance is one of the most overlooked fashion variables.

Bad:

- Shiny shoe.
- Shiny trouser.
- Shiny jacket.

Result:

- Visual overload.

Good:

- Matte trouser.
- Matte knit.
- Suede loafer.

Result:

- One premium surface.
- Controlled texture.

## 12. Scoring Framework

Scores should be explainable and decomposable.

Avoid single opaque scores unless the components remain available.

### Proposed Score Families

- Human match score.
- Garment quality score.
- Outfit coherence score.
- Psychological effect scores.
- Context match score.
- Failure penalty score.
- Taste score.
- Final recommendation score.

### Scoring Principles

- Scores are relationship-dependent.
- Scores should preserve source and model/rule version.
- Scores should expose confidence.
- Scores should distinguish absence of evidence from negative evidence.
- Scores should be testable against human review.

### Example Score Object

```json
{
  "final_score": 8.6,
  "components": {
    "visual_similarity": 7.4,
    "human_match": 9.2,
    "psychological_match": 8.7,
    "emotional_coherence": 9.5,
    "context_match": 8.1,
    "taste_score": 8.8,
    "failure_penalty": 0.4
  },
  "confidence": 0.78,
  "ontology_version": "draft-001"
}
```

## Implementation Requirement

The ontology should become both:

- A human-readable doctrine.
- A machine-readable schema.

Every future service should be able to answer:

- Which ontology version did this use?
- Which signals were detected?
- Which scores were computed?
- Which failures were mapped?
- Which context was assumed?
- Why did the system recommend this?

