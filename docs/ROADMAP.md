# Delivery plan

P0.1 remediation baseline: 17 November 2026. Deadline: 15 December 2026; dates use Asia/Colombo. [PROJECT_STATUS.md](../PROJECT_STATUS.md) is the only live status tracker. This plan does not authorize implementation or claim completed work.

Two developers need **136 mandatory person-hours plus 24 hours contingency = 160 hours** through 14 December. Capacity requires confirmation; allow roughly 3–3.5 focused hours each per day, with uneven work distribution. A owns protocol/chain, B owns verifier/analysis/viewer; both review security changes. Re-estimate after P1.1 and the first evaluated transaction. No subagent work is required.

The [organizer page](https://www.coinceylon.com/unihack2026/) lists 19 November–15 December and teams of 2–5 from one university. Owner-supplied registration `UH26-FFYM2X` is recorded in status; the individual receipt was not independently retrieved. Eligibility and exact submission cutoff still require confirmation. The owner enabled local P1.1 immediately on 18 November. The published competition dates still govern eligibility. Check competition rules before representing local pre-window work as eligible.

## Critical path and scope discipline

```mermaid
flowchart LR
  P0[0 Architecture and P0.1 remediation] --> P1[1 Protocol foundation]
  P1 --> P2[2 Real Preprod CLI slice]
  P2 --> P3[3 Key lifecycle and local confidentiality]
  P3 --> P4[4 Narrow evidence-based comparison]
  P4 --> P5[5 Browser viewer and adoption story]
  P5 --> P7[7 Release and demo]
  P5 -. early completion and extra capacity only .-> P6[6 Optional Midnight]
  P6 --> P7
```

Mandatory: signed private bundles, DB-independent verification, real issuance/revision, secure issuer lifecycle, salary/fee/employer comparison, reproducible demo, public Apache-2.0 repository and 2–4 minute video. One fictional issuer, one local operator, English text PDFs, synthetic data and testnets only.

Deferred beyond the mandatory submission: hosted private cases, accounts, counselor grants, multiuser sharing/reviews, private database migrations, durable analysis queues, automated private backups, hosting and broad clause extraction. Private bundles can be explicitly shared outside the application; downloaded copies are not revocable. APIs/schema retain full security activation gates. Local storage still requires encryption, owner-only permissions, explicit export, cleanup and redaction. Do not replace a deferred service with an unauthenticated endpoint.

| Phase | Revised window | A hours | B hours | Total | Exit evidence |
| --- | --- | --- | --- | --- | --- |
| P1 | 19–21 Nov | 10 | 6 | 16 | Reproducible vectors and codec/artifact schema |
| P2 | 22–27 Nov | 26 | 10 | 36 | Real bootstrap, issue, revise; independent verification |
| P3 | 28 Nov–3 Dec | 22 | 10 | 32 | Recovery/revocation and local confidentiality tests |
| P4 | 4–7 Dec | 6 | 14 | 20 | Narrow evaluated comparison |
| P5 | 8–9 Dec | 4 | 8 | 12 | Viewer, cold setup and adoption story |
| P7 | 10–14 Dec | 10 | 10 | 20 | Reproduced release, video and submission evidence |
| Reserve | Throughout | 12 | 12 | 24 | Failure recovery, not optional expansion |

P2 needs CLIs and, only if the wallet requires it, a minimal public-transaction signing bridge. Browser UX follows in P5. No phase completes by date alone; emulator/mock results cannot replace network evidence.

## Phase 0 — architecture only (16–17 November)

Deliver 13 documentation files and official-source research. P0.1 corrects the eight review findings, adds test requirements/ADRs, reconciles scope and validates documentation. Acceptance: every finding maps to normative rules and future tests, links remain stable, and status distinguishes design closure from implementation validation. No Git initialization, installs, code, wallets, transactions or phase advancement in P0.1.

<a id="phase-1--reproducible-foundation-1920-november-8-person-hours"></a>
<a id="phase-1--reproducible-foundation-1921-november-16-person-hours"></a>
## Phase 1 — reproducible foundation (16 person-hours estimated)

Entry requires reviewed P0.1 specifications and owner authorization. Local P1.1 starts immediately per the 18 November instruction. Later phases open on verified prerequisites and applicable authorization. Dates in the table remain planning estimates. A owns protocol/Aiken. B independently reviews vectors/tooling.

- `P1.1` (12 hours): minimal Git/TypeScript/Aiken workspace, official LICENSE/ignores, compatible pins, deterministic encoders, TypeScript signing, independent Aiken digest reconstruction/verification, full positive/adversarial vectors and secret scan. Follow status, report and stop.
- `P1.2` (4 hours, separately authorized): freeze datum/redeemer codecs and complete deployment-artifact/parameter schema; test constructors/trailing fields; choose provider/wallet configuration without committing credentials.

Acceptance: clean checkout reproduces intermediate bytes/digests; forbidden Ed25519/encoding inputs fail consistently; no custom curve code. Unsupported runtime behavior blocks completion/freezing. P1.2 tests manifest completeness and parameter ABI. Record actual commands, versions, fixture/source hashes and results. Local tests establish no ledger/provider/identity claim.

<a id="phase-2--early-cardano-vertical-slice-2124-november-32-person-hours"></a>
## Phase 2 — early Cardano vertical slice (22–27 November; 36 person-hours)

Entry: P1 accepted and P2 authorized. A owns scripts/builders; B owns CLI verification/provenance. Unsupported lifecycle handlers fail closed. A limited pilot is disposable; changed P3 scripts require a fresh deployment and replayed evidence.

- `P2.1` (16 hours): registry bootstrap/reference checks, one-shot document mint and revision validators. Unit/property tests prove signer/token/predecessor/address/value invariants; evaluate resource costs early.
- `P2.2` (12 hours estimated): reproduce scripts/parameters/policy IDs, validate provider history and reference inputs, then build and evaluate the unsigned Preprod bootstrap for owner review. Wallet signing and submission require a separate explicit approval. Issuance/revision follow confirmed bootstrap. Add only a fixed-origin public-transaction signing bridge if required.
- `P2.3` (8 hours): fresh CLI verifies both revisions without PassageProof DB/API; tampered files and counterfeit roots fail; inspect complete transaction payloads for private data.

Acceptance: at least three real confirmed Preprod transactions (bootstrap, issue, revise), actual IDs/blocks/3-block-depth observations, datums/reference inputs and independently reproduced policy IDs. Wrong key/predecessor/fake registry, extra mint/burn and multiple-satisfaction cases fail adversarial tests. Timeout/stale reads yield unknown. An ADA transfer or metadata-only anchor does not count. Retain sanitized receipts and runnable CLI mini-demo.

If the slice fails by 27 November, use reserve and reduce later breadth. Never omit security checks or substitute UI labels for Aiken enforcement.

<a id="phase-3--lifecycle-confidentiality-persistence-2529-november-32-person-hours"></a>
## Phase 3 — lifecycle and local confidentiality (28 November–3 December; 32 person-hours)

Entry: P2 accepted and phase authorized. The former multiuser persistence build is deferred. A owns lifecycle/verifier; B reviews recovery and local file protection.

- `P3.1` (18 hours): rotation, suspension/resume, compromise marking and terminal issuer/document revocation. Enforce separate withdrawal branches and immediate key inequality. Changed bytecode requires fresh artifacts/root and replay of the core slice before lifecycle acceptance.
- `P3.2` (8 hours): bounded authenticated-history checks reject reused keys and missing history. Public intent/receipt journal supports restart, unknown submissions, stale-intent conflicts and rollback demotion; no durable private jobs.
- `P3.3` (6 hours): local save/export, encryption/owner-only permissions for app-managed artifacts, cleanup/expiry, redacted logs and public/private separation. No login, private database, grants or hosted upload API.

Acceptance: real rotation and document-revocation transactions reread; historical signatures still resolve; old keys cannot issue; issuer wallet cannot revoke after suspension/compromise/registry revocation; governance can withdraw then. Recovery through supported tools rejects both current and older retired keys. Test contract enforcement separately from governance/verifier checks.

Tests: full lifecycle matrix, missing/stale/cyclic history, higher-epoch key reuse, altered ciphertext/AAD, missing master key, path traversal, file modes, plaintext cleanup, independent exports, restart/rollback. No private hashes/openings in public journals/transactions. Completion needs actual test output and chain receipts; deferred service tests remain deferred, not passed.

<a id="phase-4--evidence-backed-ai-comparison-30-november3-december-24-person-hours"></a>
## Phase 4 — evidence-backed AI comparison (4–7 December; 20 person-hours)

Entry: usable lifecycle independent of AI. B owns parser/rules/model, A reviews attacks. One local comparison process; no hosted queue.

- `P4.1` (10 hours): freeze synthetic/held-out pairs, test isolated text extraction and page/span mapping; compare salary, fee and employer only.
- `P4.2` (6 hours): choose documented provider/API and budget/data policy; make a real bounded request; validate schema/evidence; honest deterministic fallback. Default cache is memory-only per run.
- `P4.3` (4 hours): evaluate supported/ambiguous/injection/error cases and export a private report for local viewer selection.

Acceptance: validated source spans for every substantive finding, no fraud/official-verification claims, scoped held-out targets with actual denominators. An AI claim requires an evaluated real model run. Sandbox escapes, cross-run cache references and incomplete-input success are failures. If no model passes, record deterministic-only scope; rules or prerecorded prose cannot be labeled live AI.

<a id="phase-5--worker-experience-and-adoption-story-46-december-16-person-hours"></a>
## Phase 5 — worker experience and adoption story (8–9 December; 12 person-hours)

B owns minimal Next.js/React viewer/pitch; A reviews reproducibility. Local file/bundle/report selection, separate trust labels, cited differences and revision status are mandatory. No account, worker wallet, private upload or saved dashboard. Test keyboard/360 px layout, browser storage/network privacy, outages, clean setup, supported issuer wallet and demo reset. A user can identify a seeded change and export evidence.

Document counselor/issuer adoption and payer hypotheses. Run synthetic usability sessions only if available and outreach authorized; absent sessions mean unvalidated adoption. Owner scope decision on 3 December 2026: AI technical review and automated browser checks replace human review for the competition MVP; adoption remains unvalidated. Completion: core flows and must-fix issues closed, reproducible demo ready. **Revised core freeze: 9 December.**

## Phase 6 — optional Midnight predicate (7–9 December; at most 12 person-hours)

Baseline allocates **zero mandatory hours** to Midnight. Defer unless P1–P5 finish early by 6 December, reserve remains intact, and an additional 12 person-hours are confirmed and authorized. Do not compress security work to enter P6. Otherwise proceed to P7.

If entered: at most 4 hours for compiler/runtime/local prover/network compatibility; 12 total for authenticated record, fee-bound proof, revocation, negative tests and public read. Acceptance requires a real accepted proof transaction, independent read, no witness leakage, restart/latency evidence, and wrong-opening/over-cap/replay/revoked/unauthorized cases failing. Cut after 4 hours without compatibility or entirely after 9 December without acceptance. No simulator substitute.

## Phase 7 — harden, rehearse, publish, submit (10–14 December; 20 person-hours)

Both developers: 8 hours clean-environment/security checks, 8 hours documentation/license/video/rehearsal, 4 hours authorized publication/submission evidence. Record source version, deployment artifacts, real testnet smoke, dependency/secret scan and tested setup. Public GitHub uses Apache-2.0; video lasts 2–4 minutes. Describe tested scope only; label prior recordings with date/source/transaction IDs.

Completion requires public repository accessibility, reproducible verifier, final tests, video link/duration and actual submission receipt. Authorization must cover publication/submission at that time; P0.1 does not authorize them. **Internal readiness: 13 December, 18:00 Asia/Colombo.** Official submission cutoff: 14 December 2026, 12:00 noon Asia/Colombo (organizer email 21 November); official GitHub access request by 5 December. No deadline extension assumed.

## Contingency and completion rules

Use 24 reserve hours for protocol incompatibility, contract costs, provider/faucet delay, redeployment and release failures. Cut extra issuers, broad analysis, hosted services and Midnight first. Never cut real Cardano execution, signature/lineage checks, private-file controls, negative tests, evidence citations or truthful labels.

Failed gates remain incomplete. Changed scripts/network/protocol require new affected deployment evidence. Documentation changes need documentation validation, not invented functional test runs. Legacy phase anchors are retained at their sections for stable links.
