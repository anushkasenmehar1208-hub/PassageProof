# Architecture

Proposed Phase 0 baseline, 16 November 2026. Nothing below is implemented. See [PROJECT_STATUS.md](../PROJECT_STATUS.md) and [DECISIONS.md](DECISIONS.md).

## Shape and boundaries

P0.1 reduces the mandatory build to a small TypeScript workspace with local issuer/governance/verifier/comparison CLIs, a Next.js/React viewer, shared protocol packages and Aiken contracts. Keep logic outside React so the CLI/browser share deterministic verification. One bounded local analysis process handles parsing/model requests; CLIs reconcile chain state using a public intent/receipt journal. Hosted private cases, sessions/grants, SQLite private persistence and a durable worker queue are deferred. No microservices, Redis, message broker, vector database or separate chain indexer.

```mermaid
flowchart LR
  I[Issuer and governance local tools] -->|public transaction bytes| T[Testnet wallet or minimal wallet bridge]
  I --> P[Cardano provider adapter]
  U[Browser local file selection] --> V[Shared verifier]
  L[Local comparison CLI and isolated parser] --> A[AI adapter: bounded synthetic text]
  L -->|explicit private report export| U
  I -->|explicit private bundle export| U
  V --> P
  P --> C[Cardano Preprod: Aiken state machines]
  X[Independent verifier CLI] --> P
  X -->|reads locally| F[Private verification bundle]
  M[Optional local Midnight prover] --> N[Midnight test network]
```

Arrows are data flows, not a promise of direct SDK compatibility. The CLI accesses chain data through a configured provider or node. Each external boundary has an adapter and contract tests.

## Components and purpose

| Component | Responsibility | Must not do |
| --- | --- | --- |
| Worker UI | Local file selection, integrity checks, status display, evidence navigation | Treat possession of a QR link as authority; require a worker wallet |
| Issuer CLI + minimal wallet bridge if needed | Prepare private bundle, sign fixed protocol message locally, request wallet transaction signature | Send signing keys or wallet seeds to the server |
| Protocol package | Strict schemas, canonicalization, hashes, signature byte contract, datum codec | Normalize file bytes or derive authenticity from AI |
| Verifier package + CLI | Repeat signature/lineage/current-state checks, export granular results | Trust server status flags or caller-provided issuer keys as roots |
| Next.js viewer / optional public read adapter | Local file/report selection and bounded public chain reads; private DAL deferred | Upload/persist selected private files; expose provider secrets in client bundles |
| Local comparison process | Isolated PDF extraction, evidence validation, bounded model invocation | Execute document instructions, persist an unprotected private queue or hold signing keys |
| Cardano adapter | Build/evaluate/submit supported testnet transactions, read assets/history | Accept arbitrary endpoints or unrestricted transaction relaying |
| Aiken scripts | Enforce registry controls and document state transitions | Determine legal authenticity or inspect private PDF content |
| Local files/public journal | Explicit protected private saves/exports; public plans/receipts for restart | Mix private data into public logs/journal or become cryptographic truth |
| Deferred service/DAL/database | Future authenticated cases, grants, jobs and encrypted storage; full activation tests required | Become mandatory P3 scope or bypass controls because the demo is local |
| Optional Midnight module | Real proof of a narrow issuer-attested fee predicate | Pretend a Cardano–Midnight light-client bridge exists |

If the deferred service is enabled, retain its server data-access authorization boundary and safe DTOs. The mandatory viewer has no private upload/login/mutation routes; public read adapters still keep credentials server-side. See [official data security guidance](https://nextjs.org/docs/app/guides/data-security).

## Primary flows

### Issuance and revision

1. Locally select a synthetic PDF; hash exact bytes and private metadata; generate a new 32-byte random commitment opening.
2. Choose the document mint seed UTxO for first issuance, or fetch the current document state for a revision. Derive the public header using the pinned deployment manifest.
3. The local issuer signer validates the canonical input profile, displays file/hash/context, and signs the header digest. The local builder receives only public commitment/header/signature; no private server upload is required.
4. Build a bounded transaction against the current registry reference and state. Decode and display its actions, outputs, network, required signers, fees, and collateral before the issuer wallet signs.
5. Submit the exact signed transaction once; record its deterministic transaction ID in the public local journal. Poll inclusion/confirmation; a transport response or wallet signature is not completion. A restart rereads chain before retrying.
6. Reconcile with the chain; only then show current anchored state. Deliver the private verification bundle directly to the worker. A revision consumes the preceding state and records the previous header digest; old bundles remain verifiable as historical artifacts.

### Verification independent of the service

1. Read supplied file and bundle locally. Validate schema, lengths, algorithms, maximum sizes, and manifest trust root.
2. Recompute the private commitment and signature digest. Verify the detached signature with the historical key authenticated through the registry history.
3. Read chain history/current state, validate canonical mint provenance and expected validators, then establish authorization at anchoring and current revision/revocation/key status.
4. Return separate factual dimensions and chain observation time/block. Offline mode can validate bytes/signature against an explicitly trusted cached checkpoint, but cannot promise current authorization or revocation status.

The public Git repository will contain the verifier and deployment manifest, not private bundles. In the MVP, independent verification means independent of PassageProof's server/database; use of a hosted chain provider still trusts that provider's view of the ledger. A node or second provider can strengthen that boundary. Never describe provider JSON as a trustless inclusion proof.

### Advisory analysis

The operator selects two local synthetic files; a bounded local process extracts page-indexed text, compares salary/fee/employer, optionally invokes the selected real model with bounded text, and validates citations. A fresh run owns its input IDs and memory-only cache; saved artifacts follow encryption/access rules and reports are explicitly exported for local browser selection. Reports bind exact inputs/configuration and cannot update signed documents or chain decisions. Deferred service processing instead uses authorized case-scoped storage/cache/jobs, as specified in DATABASE/API/AI_SYSTEM.

## Data classification

| Class | Examples | Allowed location |
| --- | --- | --- |
| Public protocol | Randomized commitments, asset IDs, script hashes, key epochs, public keys, signatures, revision/status, transaction graph | Testnet, public deployment manifest |
| Private case | PDF bytes, raw document digest, opening, private metadata, salary, quotations, report, access grants | Local bundle or authorized encrypted storage |
| Secrets | Signing keys, wallet seed, session tokens, AI/provider credentials, encryption key, Midnight witnesses | Operator-controlled secret store; never repo or logs |
| Evidence of external checks | Narrow claim and source, reviewer, expiry; supporting private correspondence | Restricted review record; only sanitized summary shared |

Public commitments still reveal document activity, revision count, issuer relationships, and timing. Off-chain confidentiality is not anonymity. QR codes contain only a service URL and opaque case locator; never an opening, raw file hash, embedded document, or persistent access token.

## Deployment and operational assumptions

- First demo runs local CLIs and a small viewer on one operator-controlled machine. Private artifacts remain outside the served tree/repo, with the [local-file boundary](SECURITY.md#mandatory-local-file-boundary). Hosting, private SQLite storage, login and durable queues are deferred beyond mandatory scope.
- Pin protocol runtimes/package manager in P1, then application commands/ports at their later phase gates. For the deferred service, ephemeral storage/multiple writers are incompatible with its proposed SQLite/file layout.
- A future hosting decision requires an explicit ADR and full persistence/access tests; use PostgreSQL/private object storage only for an actual need. It is not a dependency of this local demo.
- One local analysis run at a time; bounded retries, cleanup on failure, explicit rerun after interruption. No durable private-job recovery claim. Public chain intents survive through the journal and fresh queries. Deferred queues require lease/restart tests before activation.
- Read operations tolerate provider outages by returning unknown/stale. Mutation retries recheck current UTxOs and idempotency; they never silently create a second logical version.
- No mainnet config is supported. Preprod is the proposed Cardano network; any switch requires a new deployment manifest and fresh evidence.
- A changed Aiken script requires a new deployment, not an upgrade to a live UTxO. If P3 adds lifecycle behavior absent in P2's pilot, regenerate the dependent policies/manifest and repeat the real issue/verify/revise acceptance on the final scripts. Historical pilot receipts remain labeled with their original artifacts.

## Proposed repository structure

Only the Markdown files exist in Phase 0. The following is a future layout, not scaffolding already created:

```text
apps/web/                     local-file viewer; public read/wallet bridge only if needed
apps/worker/                  deferred durable service worker; do not scaffold in core
packages/protocol/            schemas, signed-byte encoding, datum codec
packages/verifier/            deterministic checks and trust-state result model
packages/cardano/             transaction builder and provider adapters
packages/analysis/            extraction, deterministic rules, model adapter
packages/storage/             local encryption/export helpers; private DB migrations deferred
contracts/cardano/            registry spend/bootstrap, document spend/mint; Aiken tests
contracts/midnight/           optional Compact feature, only after its gate
tools/issuer/                 local key generation/signing and enrollment tools
tools/verify/                 independent verifier CLI
tools/compare/                bounded local comparison and report export
fixtures/synthetic/           labeled, generated example documents and expected cases
deployments/preprod/           public manifests, parameters, script artifacts, provenance
evidence/                     sanitized test records and real testnet receipts
tests/integration/            provider/transaction/local file checks; DB tests deferred
tests/e2e/                    worker and issuer flows
docs/                         specifications and ADRs
PROJECT_STATUS.md             single progress and handoff authority
AGENTS.md                     future coding-agent contract
README.md                     honest entry point and later exercised setup instructions
LICENSE                       full Apache-2.0 text, to add in P1
```

## Dependency and compatibility gates

Proposed core: Node.js active LTS, TypeScript, schema validation/duplicate-aware JSON parsing, tested JCS, vetted Ed25519/runtime crypto, a unit runner, Aiken + stdlib; later Mesh/provider adapter, PDF.js, Next.js/React and browser checks at their phase gates. SQLite/database/auth/queue dependencies are deferred. These are selections to validate, not installed pins. Use only the minimum needed per phase; P1.1 includes no application stack. Strict crypto profiles and parameter/script reproducibility must pass before protocol/deployment freeze.

Mesh has an [official Blockfrost provider](https://meshjs.dev/providers/blockfrost); Aiken publishes an [end-to-end Mesh example](https://aiken-lang.org/example--hello-world/end-to-end/mesh). Neither proves that our exact contracts, browser, wallet, and tool versions work together. P1/P2 must test datum encoding, script version, reference inputs, signature verification, evaluation, collateral, submission, and historical reads.

AI provider and model remain unselected until a real request, documented schema behavior, data handling, price cap, and evaluation can be checked. No undocumented endpoint is assumed. Midnight's complete network-specific version set is separately gated in [BLOCKCHAIN.md](BLOCKCHAIN.md).

## Nonfunctional targets to measure

Synthetic PDF limits: 10 MiB/file, 20 pages, 100,000 extracted characters/file, two files per comparison. Verification should complete locally within 2 seconds for these fixtures excluding network time. Analysis should complete within 60 seconds on the selected hardware/provider or return a timeout/incomplete state. Confirmation time is network-dependent and must be shown, not hidden behind a timer. These are acceptance targets, not benchmarks already obtained.
