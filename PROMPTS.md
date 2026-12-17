# AI intake

No prompts or Gemini calls are in use.

TODO Version the intake prompt alongside its structured output schema. Distinguish supplied fields from inferred values and let users review both. Test missing units, ambiguous volumes and invalid responses with manual fallback.

## Phase 3 development scope

The engineering request asked Codex to calculate deterministic costs, separate uncertain savings and verify five synthetic cases. The application uses no runtime prompt for this work. Future intake should supply only editable workload fields. Explanations may summarize the returned evidence and assumptions without choosing rates or altering amounts.

## Phase 3.1

The selective integration request supplied Claude's independent implementation and human-reported Sol examples. Codex compared the source, adapted accounting and explanation ideas and verified the examples locally. Sensitivity and eligibility explanations use deterministic templates. No AI is called at runtime.
