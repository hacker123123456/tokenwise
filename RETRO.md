# TokenWise retrospective

## 1. What was the hardest bug, and how was it found?

The hardest bug I faced was figuring out why Gemini intake kept falling back to manual entry. A visitor could submit the same workload description and end up back at manual entry for several different reasons. A short deadline was one possible explanation, so the first check was whether any response headers had arrived. The original Interactions adapter allowed 25 seconds on the server and 30 in the browser. An authorized attempt with a 60-second deadline and low thinking still timed out before headers arrived. There was no usage record to justify refunding the reservation.

Model discovery advertised generateContent. Moving to that single-turn method made it possible to record elapsed time, header arrival and upstream status separately. A short Flash-Lite request succeeded, but the structured Sol request returned HTTP 400. After the provider schema was simplified, the next structured attempt returned HTTP 200 upstream and HTTP 502 locally. That narrowed the investigation to response handling. It did not identify the exact rejected field.

The useful fixes were staged diagnostics, a smaller provider schema and a regression test for grouped numbers. The raw response was deliberately unavailable, so the specific cause of the live 502 remains unknown. A later protected production run confirmed one admission and settlement. Keeping manual entry available meant a failed extraction never had to become a failed calculation.

## 2. Which decision changed during the week?

I originally allowed a benchmark result to justify recommending a cheaper model. I reversed that decision when it became clear how little a general score could tell me about a specific workload. The original idea was attractive because a ranked list of cheaper models makes it easy to explain where the savings might come from. It also introduced an assumption the calculator could not check. A coding benchmark says very little about whether a particular application will preserve its retrieval accuracy, latency or acceptable failure rate after migration.

I moved substitutions with insufficient quality evidence into conditional recommendations. The engine can still calculate what a candidate would cost and explain why it is worth testing. A benchmark alone now supports a conditional trial. An actual substitution in the supported estimate needs workload-specific validation. Synthetic integration fixtures can supply that evidence explicitly. The public editor does not assert it on the visitor's behalf.

That change reduces the headline savings in some reports. It also prevents a misleading second error. A model change can alter batch eligibility, cache write premiums and the applicable context band. Each candidate needs a new ledger. Adding a standalone model discount to the old model's cache estimate would count incompatible assumptions together. The results now distinguish total trial savings from the extra amount beyond the supported plan.

## 3. How did the intake prompt evolve?

The extraction instruction asks Gemini to copy numeric expressions as written and leave missing fields blank. This example comes from the grouped-count regression in [the extraction tests](tests/ai/extraction.test.ts). It reproduces an earlier validation failure offline. The exact input behind the original live failure is unknown.

> We use OpenAI GPT-6.2 Sol for customer support. We process 100,000 requests per month with 4,000 input tokens and 500 output tokens per request. Around 80% of the input prefix is repeated and 50% of requests can wait 24 hours. Good-enough quality is acceptable.

An offline reproduction supplied `100000` and `4000` as the extracted counts. The earlier evidence check rejected those strings because the source included commas. A permissive substring check would have introduced a worse error by allowing `100` to stand in for `100,000`. The revised check accepts equivalent whole grouped counts while rejecting partial groups, malformed separators and partial decimals. The test passes the reviewed draft into the deterministic engine and verifies the $1,300 baseline.

The instruction stayed at version one. What changed was how the application enforced it. After a structured request failed, the provider schema dropped length and array bounds while local validation retained them. A later live request reached HTTP 200 upstream but still failed locally. Without the raw response, I cannot tell whether grouped numbers caused that failure. The regression protects against a specific error we can reproduce.

## 4. How were AI coding tools used, and where did they go wrong?

I used ChatGPT to discuss the implementation. Claude supplied a separate reference implementation and proposed changes. Codex compared those files with the repository, adapted useful controls and wrote implementation and test code. The development log records specific choices that can be checked against the resulting files. The example selection and confirmation dialogs were adopted while the existing draft shape, storage key and explicit persistence path were retained. Introducing a second reducer would have made it harder to determine which copy of the workload was authoritative.

I rejected Claude’s suggested changes to Groq GPT-OSS text prices and Anthropic cache reads after checking the official provider tables on December 16. The tables supported the existing entries. The later catalogue test checks the register against the code. A matching document and implementation can still share the same error, which is why the external comparison matters.

Gemini has a different role inside the product. It extracts editable suggestions. TypeScript owns all arithmetic and eligibility decisions. Mocked responses exercise invalid data and timeouts, while disposable PostgreSQL tests verify concurrency and access controls. An owner inbox test established only the owner workflow. The external visitor sender still needs verification.

## 5. How would you rate your work?

- **Discipline — 9/10.** I spent 24 hours on the project across all six days and kept a record of the work, though recording hours alongside each change would have made the final review easier.
- **Code quality — 8/10.** I kept the cost engine separate from Gemini and tested how discounts interact, but the report email flow still has several failure states that take careful reading to understand.
- **Design sense — 8/10.** I made it possible to edit workloads from the review screen and use the calculator with a keyboard, though the long results page still needs feedback from people using smaller screens.
- **Problem-solving — 9/10.** I separated Gemini timeouts from local validation errors and added a regression for grouped numbers without assuming that the fixture explained every failed request.
- **Product thinking — 8/10.** I let visitors see their savings before asking for an email and tailored the next step to the amount saved, but I still need conversations with people who pay for LLM APIs to check whether those choices meet their needs.
