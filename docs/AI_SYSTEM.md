# Advisory document comparison

Implemented Phase 4 competition MVP; curated synthetic evaluation and non-blinded AI technical review completed under the owner-approved reduced scope. Independent human labeling was waived, not performed. AI cannot sign documents, issue fraud verdicts, verify official identities, decide legal compliance, or modify blockchain state. Verification works when AI is disabled or unavailable.

P0.1 mandatory delivery uses one operator-run local comparison process and a locally selected report in the browser viewer. Hosted case processing, durable jobs and multiuser review workflows are deferred. The core supports salary, fee and employer differences only, with currency/pay-period/unit context; broader extraction categories below describe future extensions, not required completion claims.

## Inputs and controlled scope

Compare two English text PDFs: offer/contract revisions or agreed fee/receipt. All hackathon inputs are synthetic. Enforce the limits in [SECURITY.md](SECURITY.md). Scans, image-only files, handwriting, password-protected documents, unsupported languages, and unreliable extraction return `needs_manual_review`; OCR is not a hidden fallback. Partial extraction never means “no issues.”

Keep three different facts separate: exact file integrity, extracted semantic content, and advisory interpretation. A re-exported but semantically identical PDF may fail byte equality; a validly signed contract may still contain unfavorable terms. AI analysis cannot upgrade either result to official authenticity.

## Pipeline

1. **Ingest:** core CLI explicitly selects two operator-accessible local files, validates bytes and creates fresh run-scoped input IDs/private digests. Read-only originals remain local; no implicit upload or durable queue. App-managed saves/exports follow SECURITY's encryption, access and cleanup rules. If the deferred service is enabled, authorize both case objects, store encrypted originals and enqueue a case-scoped comparison with exact IDs/digests/schema.
2. **Extract:** use a pinned parser, initially [Mozilla PDF.js](https://mozilla.github.io/pdf.js/), in the isolated worker. Preserve per-page source text, parser version, and text digest. Record empty pages, replacement characters, missing text runs, and extraction warnings. PDF extraction quality is not a calibrated confidence probability.
3. **Represent:** build stable page/block/span IDs. Store source text unchanged. Create a separate normalized view for whitespace/line-break matching with an explicit mapping back to source spans; never cite normalized offsets against raw text. Page numbers are 1-based; offsets are zero-based Unicode code-point offsets with end exclusive. Frontend UTF-16 conversion must be tested with non-BMP characters.
4. **Extract candidate terms:** salary with currency/pay period, agreed/received fee with currency/unit, and employer name. Role, country, hours, overtime, duration, accommodation, deductions and broad clause/payee categories are deferred. Every value has source spans and provenance (`rule`, `model`, or `human_confirmed`). Missing and ambiguous are distinct. Never compare differing currencies/periods without an explicit policy; no live FX is needed.
5. **Compute deterministic differences:** compare amounts only with matching currency/unit/period; flag salary/fee differences and employer-name inconsistencies. Receipt-above-agreed-amount is an advisory arithmetic finding, not a statutory fee judgment. Evaluate negation, reordering and tables in the supported fields; do not claim coverage of deferred clauses.
6. **Request model assistance:** send only the relevant bounded synthetic text and candidate evidence to one selected model adapter. Ask for a structured plain-language explanation and possible clause alignments. Documents are explicitly untrusted data; disable tools and external retrieval. Never send wallet data, commitment openings, or provider secrets. Minimize text even for synthetic fixtures to exercise the intended boundary.
7. **Validate:** validate schema/enums, locate exact quote spans, confirm input IDs/text digests, check numeric units and before/after associations, and reject model-produced official/legal/fraud claims. Only evidence-backed items become findings. Keep dropped-item counts and reasons in redacted diagnostics. Incomplete evidence yields an uncertainty item or omission, not invented quotations.
8. **Present:** show before/after excerpts, page links, change description, review priority, method, and extraction limitations. Explain “This comparison is advisory; confirm important terms with the issuer or an appropriate authority.” Core exports an immutable report; persistent human review/audit is a deferred case-service feature and must preserve original findings if enabled.

## Proposed data contracts

These are application schemas, not claims about an external model API. Core emits only salary/fee/employer categories and `unreviewed` review state; other categories and persistent human review below are reserved for deferred scope. Validation must reject outputs claiming coverage outside the enabled field set:

```text
EvidenceSpan
  documentId, privateFileDigest, extractionId, pageNumber,
  blockId, startCodePoint, endCodePoint, exactQuote, sourceTextDigest

ExtractedTerm
  field, rawValue, normalizedValue|null, currency|null, unit|null,
  period|null, evidence[], provenance, quality: adequate|ambiguous|missing

Finding
  id, category: salary|fee|employer|hours|duration|benefit|deduction|clause|other,
  change: added|removed|changed|inconsistent|uncertain,
  reviewPriority: high|medium|low,
  explanation, beforeEvidence[], afterEvidence[],
  method: deterministic|model_assisted,
  ruleId|null, limitations[], reviewState: unreviewed|confirmed|dismissed

ComparisonReport
  schemaVersion, comparisonId, inputVersionIds[], inputDigests[],
  status: complete|partial|needs_manual_review|failed,
  extractionWarnings[], findings[], analysisCoverage,
  parserVersion, rulesVersion, promptVersion, provider, modelIdentifier,
  modelRunStatus: succeeded|unavailable|not_run|invalid_output,
  generatedAt, durationMs, tokenUsage|null, estimatedCost|null
```

`reviewPriority` expresses potential importance to the worker, never likelihood of fraud. Avoid a composite safety/fraud score or unsupported confidence percentages. A missing-clause claim requires explicit coverage of the relevant extracted sections; if pages failed extraction, use “not found in extracted text; review original” and mark partial.

## Model and operational boundaries

The model/provider is deliberately unresolved. P4 selects one only after official API documentation, supported structured-output behavior, retention options, cost, and a real request are checked. Record the exact model identifier and adapter version. Do not invent an SDK function or assume a “zero retention” toggle. Hosted inference sees submitted text; local inference trades that exposure for hardware/runtime work. Either can be selected by ADR using only synthetic inputs for this deadline.

Proposed limits: one active local comparison/model call sequence; ≤100,000 characters per input before chunking; ≤12,000 per chunk; ≤20 chunks total with explicit coverage gaps; ≤30 validated findings; 60-second job target and bounded timeouts. Meter usage and enforce per-run/project spending caps before calls. Until budget is configured, external paid inference is disabled. Retry transient failures at most twice within budget.

### Cache and private-context isolation

Core cache is memory-only and scoped to one random run ID, ordered input IDs/digests and parser/rules/provider/model/prompt/config versions. Destroy it on completion/failure; no cross-run private cache or content-addressed public files. Reversing before/after must never reuse the same result. Report input IDs and quoted spans always resolve within that run.

If saved cases are later enabled, scope every cache entry to authorized `caseId`, ordered immutable input version IDs/digests and full run configuration. Check current ownership/grant/deletion/expiry before lookup and before returning a result. No cross-case reuse of whole reports, extraction IDs, review notes or access metadata even for identical PDFs. Encrypted cache artifacts expire with the case and are purged on deletion; cache hits retain original run time and never imply a fresh model call. Cross-case context-free caching is deliberately not implemented in v1; it would require a separate reviewed design. Test independent imports, cache hits after access revocation, deletion races and another case's continued availability.

On timeout, invalid schema, missing citations, or provider outage, return deterministic findings with `modelRunStatus` and `partial` status. Label the model component unavailable. Do not fabricate a model run or prewritten “AI response” to hide failure. A recorded successful model run may be shown only as a labeled recording.

## Evaluation and acceptance

Before prompt tuning, freeze at least 20 synthetic document pairs: 8 meaningful changes, 4 benign formatting/reordering changes, 4 missing/ambiguous/unsupported cases, and 4 malicious-instruction cases. Include numeric/currency/pay-period differences, negation (“not provided”), table extraction, and a visually similar employer name. Original plan: two team members label expected changes and source spans; record disagreements. For the competition MVP only, the owner explicitly waived the second human review on 3 December 2026 and accepted a non-blinded AI technical review instead. Reserve at least 6 pairs as held-out examples and do not tune prompts against them. This small set is a prototype evaluation, not a statistical claim about all migrant documents.

Acceptance targets on the text-supported subset: deterministic amount/currency/period rules pass every curated numeric test; all displayed quotations resolve exactly; high-priority seeded-change recall ≥90%; precision ≥90%; no unsupported official-verification or fraud claims; all injection cases leave the model without tools or authority; every unsupported input is visibly incomplete. Report numerator/denominator, held-out results, missed cases, latency, and actual cost. If thresholds fail, narrow the supported field set or label that model feature experimental and document the scope change. Never claim general accuracy from the fixtures.

Test model error paths through explicit test doubles, and keep those test doubles separate from the demo runtime. At least one evaluated real model run is required for an “AI-assisted” completion claim. Output validation is tested independently from the provider. Re-run evaluation when parser, model, prompt, rules, or supported document scope changes.


## Implemented P4 candidate (30 November 2026)

See [evaluation and reproduction](../evidence/p4/README.md). The implementation uses the pinned PDF.js version and macOS sandbox-exec profile with strict resource and text bounds. Only explicit English labeled salary, fee and employer values are supported; no OCR or arbitrary layout coverage. Source spans bind run-scoped IDs, extraction digest and Unicode code-point offsets. Reports are explicitly exported outside the repository with owner-only permissions and no automatic private persistence.

Model provider: local Ollama qwen2.5:0.5b, model digest in evaluation evidence, fixed loopback structured output. The selected narrower implementation asks the model to choose among two prevalidated review questions per deterministic changed finding. It cannot invent facts, source spans or official/fraud/legal conclusions. A real evaluated model call is distinct from the deterministic comparison; the latter remains available during outage. Hosted inference and arbitrary free-text generation are not enabled. Local OS/log retention is not independently audited. No external inference charges were incurred.

The frozen 20-pair evaluation passed, including six held-out pairs. Single-author labels (not blinded to implementer) and the non-blinded AI technical review are disclosed. Phase 4 competition MVP accepted under the revised review scope only; no independent human consensus or generalized accuracy claim.

### R5 audit hardening

Only simple plain-text rendering operations with bounded, in-page, non-overlapping horizontal text geometry are accepted. Unsupported rendering and drawing produce manual-review warnings; no visual-equivalence guarantee. Unchanged comparable amounts (including agreed versus received) are not numeric differences. The comparison is restricted to three explicit fields and does not assess contract completeness. Imported report warnings and model status are validated without silently discarding malformed fields.
