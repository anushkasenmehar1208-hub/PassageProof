# Architecture decisions and source register

Baseline authored 16–17 November 2026. The owner approved the protocol foundation for P1.1 only. Other technical ADRs remain proposed, and the user-imposed constraints in ADR-000 apply throughout. [PROJECT_STATUS.md](../PROJECT_STATUS.md) records approvals and implementation evidence.

P0.1 adds ADR-011 through ADR-018 under the owner's explicit security-remediation instruction. They are accepted **documentation decisions for this remediation**, not permission to implement later phases or evidence that controls work. Earlier ADRs remain as history; the specific amendments/supersession below govern the current specification.

## Decision protocol

Every material change records an ADR ID, date, context, alternatives, decision, consequences, and validation required. On approval, mark the relevant proposal Accepted and record who approved it. Supersede an ADR instead of silently rewriting an incompatible protocol. Changes to signed bytes, datum constructors, trust roots, network, proof statements, privacy guarantees, dependencies, or MVP scope require explicit compatibility analysis and tests. Small implementation details within an approved design do not require repeated user permission.

### ADR-000 — Testnet, truthful claims, and architecture-only boundary

**Status:** Accepted constraint, supplied by user. **Date:** 2026-11-16. **Decider:** Project owner.

Context: a two-student project must submit by 15 December 2026 while handling a sensitive problem. Decision: test networks and synthetic data only; no legal-authenticity claims from cryptography, no official issuer/job/visa claims without scoped authoritative evidence, advisory AI, no sensitive public-chain data, independent issuer-signature/revision verification, actual Midnight proofs if included, and Phase 0 documentation only until architecture approval. Public GitHub, Apache-2.0, documentation and a 2–4 minute demo are delivery requirements.

Alternatives such as mainnet deployment, mock proofs, or implementing immediately conflict with the request and are rejected. Consequence: the initial milestone proves documentation completeness, not working software. Action: preserve these constraints in tests, UI wording, agent instructions and status evidence.

### ADR-001 — Small TypeScript workspace with one web app and one worker

**Status:** Proposed. **Date:** 2026-11-17. **Deciders:** Owner and both developers.

**P0.1 disposition:** mandatory service/worker scope superseded by ADR-012; the original design below is retained for the deferred private service.

Context: two developers need testable boundaries without distributed-system overhead. Options: modular app + worker (low operational cost, shared language, bounded scale); microservices (high integration/operations cost); browser-only app (simpler hosting, poor fit for private persistence and controlled parsing/model jobs).

Decision: Next.js/React, shared protocol/verifier packages, a persistent bounded worker, and thin provider/model adapters. Consequence: one deployable codebase with local independent verification; server compromise can expose uploaded plaintext during processing. Action: verify server/client separation, worker isolation, restart behavior and clean setup in P1–P3.

### ADR-002 — Cardano state tokens and constrained transitions

**Status:** Proposed. **Date:** 2026-11-17. **Deciders:** Owner and blockchain lead.

Context: a document hash in metadata does not enforce issuer permission, unique current revision, or revocation. Options: metadata-only anchors (low effort, weak application guarantees); mutable single document state identified by one-shot token (moderate effort, explicit history/concurrency rules); one global registry for all documents (contention and growth risk).

Decision: a per-issuer registry UTxO plus per-document state UTxO, one-shot bootstrap/mint policies, reference inputs and Aiken mint/spend constraints. Each document gets its own seed-parameterized mint policy. Four templates compile in the noncircular order specified in BLOCKCHAIN.md.

Consequences: actual enforcement, native ledger concurrency, and inspectable history; more contract tests and locked minimum ADA; explicit provenance checks needed to reject fake tokens at valid addresses. No closing/burning or upgrade path in v1. Action: P2 must measure script/transaction budgets and demonstrate actual bootstrap/issue/revise transactions before other feature investment.

Delivery consequence: a P2 pilot with fail-closed unsupported lifecycle actions is immutable. If P3 changes those scripts, use a new deployment ID/manifest and repeat the core slice on the final artifacts. Retain old evidence as historical; do not imply migration or reuse old receipts as validation of new bytecode.

### ADR-003 — Separate standard document signature and wallet authorization

**Status:** Accepted for P1.1 commitment and signature work. Transaction integration remains proposed for later phases. **Date:** 2026-11-17. **Decider:** Project owner.

Context: workers and independent verifiers should validate a document without needing the issuing wallet UI. Options: wallet data signing with CIP-8/COSE (less separate custody but additional encoding/wallet compatibility); ordinary Ed25519 document key plus wallet transaction signer (portable fixed primitive, two keys); unsigned hash anchoring (insufficient issuer attribution).

Decision: ordinary Ed25519 signs a domain-separated SHA-256 fixed binary header digest; Aiken checks it as well as the current authorized transaction signer. Salted private document/metadata commitment is bound into the header. No wallet signature masquerades as a standard detached document signature.

Consequences: independent verification and clear network/revision binding, but key-generation/custody and cross-runtime encoding tests are mandatory. Use a local signer CLI initially; browser key management is not an extra MVP deliverable. Action: prove Node/Aiken/verifier agreement with golden vectors before contract implementation grows.

### ADR-004 — Explicit governed issuer registry and historical trust

**Status:** Proposed. **Date:** 2026-11-17. **Deciders:** Owner and both developers.

Context: a key is not a legal identity, and no official key directory/API partnership has been established. Options: user-uploaded keys (trivial impersonation); claimed government verification (unsupported); a clearly governed demo registry with separate source-evidence records (feasible, honestly centralized).

Decision: one fictional issuer, governance-authorized enrollment with both key-possession checks, key rotation/suspension/revocation, and a monotonic conservative unsafe-epoch marker. Keep historical authorization distinct from current trust and official-source evidence.

Consequences: key association depends on governance; the MVP does not provide government approval, decentralized governance, or governance-key recovery. Compromise marking may distrust unaffected older keys conservatively. Action: document root distribution and demonstrate key lifecycle/independent historical verification in P3.

### ADR-005 — Private documents and randomized commitments

**Status:** Proposed. **Date:** 2026-11-17. **Deciders:** Owner and security/application leads.

Context: PDFs and low-entropy facts can be recognizable even through unsalted hashes. Options: public IPFS/encrypted public documents (irreversible availability/metadata/long-term cryptographic risk); plain public file hashes (correlation); private files and freshly randomized commitments (controlled disclosure, private opening management).

Decision: raw bytes, raw hashes, metadata, openings and reports stay local or in encrypted authorized application storage; only fixed public protocol fields are on-chain. Private bundles enable voluntary independent verification. Do not claim end-to-end encryption for uploaded files or anonymity from public transaction graphs.

Consequences: losing a bundle/opening reduces verifiability; exported data cannot be recalled; server processing sees plaintext. Action: inspect entire public transactions and logs, test access/deletion, and never put tokens/openings in QR URLs.

### ADR-006 — SQLite first; PostgreSQL only for a concrete deployment need

**Status:** Proposed. **Date:** 2026-11-17. **Deciders:** Owner and application lead.

**P0.1 disposition:** mandatory SQLite/jobs/backup scope superseded by ADR-012. The original engine choice below applies only if the deferred service is activated; ADR-016 corrects its isolation model.

Context: a single-instance hackathon system has low volume. Options: SQLite + local encrypted files (low cost/setup, single-host constraints); PostgreSQL + object storage (better scale/hosting flexibility, more credentials/migrations/operations); dual support from day one (unnecessary test matrix).

Decision: SQLite with foreign keys, migrations, persistent jobs and consistent backups. Consequence: local/durable single-instance hosting only; generic serverless deployment is not assumed. Action: test concurrency, crash recovery, purge and restore in P3; supersede this ADR if hosting requires PostgreSQL.

### ADR-007 — Deterministic comparison plus evidence-validated model explanations

**Status:** Proposed. **Date:** 2026-11-17. **Deciders:** Owner and analysis lead.

**P0.1 disposition:** ADR-012 narrows core to local salary/fee/employer comparison; ADR-016 scopes caches. Broader extraction and persistent review are deferred.

Context: ungrounded fraud judgments would be harmful and hard to validate. Options: unconstrained model verdict (quick but untrustworthy); deterministic-only differences (reliable for narrow fields, weaker explanations); rules + model assistance with exact source evidence (testable advisory scope).

Decision: English text PDFs, immutable extraction and source spans, explicit currency/period rules, structured model output validated against evidence, no safety score or fraud verdict. Model/provider selected only after documented API/budget/data-handling verification and an actual evaluated request.

Consequences: unsupported scans/languages need manual review; model unavailability leaves a labeled deterministic result; a real model run is needed for the AI claim. Action: frozen synthetic/held-out evaluation with explicit denominators and fail-closed evidence validation in P4.

### ADR-008 — Optional Midnight proof with issuer-attested cross-chain link

**Status:** Proposed, optional. **Date:** 2026-11-17. **Deciders:** Owner and blockchain lead.

**P0.1 disposition:** ADR-012 adds early completion by 6 December and extra confirmed capacity as entry conditions. The baseline allocates no mandatory Midnight hours.

Context: hybrid use may strengthen the story but the two-person schedule and rapidly changing toolkit make it a delivery risk. Options: Cardano-only core (lowest risk); one Compact private fee-bound predicate (bounded added value); fully trustless Cardano–Midnight document proof bridge (too large and unverified); simulated proof UI (prohibited).

Decision: after core acceptance, spend at most 12 person-hours on authenticated immutable fee commitment and actual within-cap proof, with a 4-hour compatibility gate and 9 December cutoff. Link to a Cardano revision through a stated issuer attestation; verify both current states off-chain. No claim of cross-chain consensus verification or payment/legal truth.

Consequences: genuine narrow privacy if successful; extra prover/private-state infrastructure and linkability; optional module disappears from working-feature claims if incomplete. Action: follow the current network support matrix, require real accepted proof transaction and independent result read, inspect public outputs, and record actual timings.

### ADR-009 — Preprod, Aiken, Mesh, and provider isolation

**Status:** Proposed. **Date:** 2026-11-17. **Deciders:** Owner and blockchain lead.

Context: a meaningful early testnet slice is the largest technical risk. Options: Preprod (mature test environment); Preview (earlier protocol change exposure); local emulator alone (fast but insufficient evidence). SDK options include Mesh and other Cardano libraries; selecting multiple initially increases work.

Decision: start with Preprod and Mesh based on official Aiken/Mesh documentation, with Blockfrost as proposed first provider. Exact compiler/stdlib/SDK/runtime/wallet versions are selected and tested in P1/P2. No mainnet configuration, automatic network fallback, or undocumented SDK calls.

Consequences: provider availability/quota and history support must be verified; a hosted read provider remains a trust assumption. Base CIP-30 network ID cannot distinguish all testnets. Action: validate historical reference inputs, datum decoding, transaction evaluation and script budgets early; change provider/network only through a recorded decision with new evidence.

### ADR-010 — Evidence-driven status and independent handoff

**Status:** Proposed process. **Date:** 2026-11-17. **Deciders:** Owner and both developers.

Context: future agents must resume without inventing completed work. Options: scattered checklists/chat memory (drift); PROJECT_STATUS.md with evidence links, next task and ADR history (clear handoff).

Decision: one current status file; phase plans stay in ROADMAP.md; normative data/bytes stay in their owning specs. Every completed feature has actual test evidence. Consequences: small documentation updates accompany behavior changes; dates never imply completion. Action: enforce handoff/checklist rules in AGENTS.md and record failed/blocked tests honestly.

## P0.1 security remediation decisions

All entries below are dated **2026-11-17**. Decider: project owner mandated remediation; principal security architect selected the concrete bounded design. Validation means future required tests unless status explicitly records documentation checks.

### ADR-011 — Contain issuer withdrawal after suspension (F1, High)

Status: accepted specification amendment to ADR-002/004. Context: wallet-only withdrawal remained authorized under suspended/revoked registries. Alternatives: require a second detached signature for every withdrawal; allow withdrawal forever; separate governance and issuer branches. Decision: issuer requires current signer + Active registry + safe epoch; governance may withdraw under any registry status. Both preserve content/token/deposit and are terminal. Keep wallet-only issuer withdrawal deliberately; before confirmed suspension, wallet theft can still cause denial of service. Validation: status/epoch/signer matrix, tombstone invariants, suspension ordering race and real P3 branch receipts. Compatibility: no change to signed-header bytes or redeemer tags; validator behavior changes before any deployment exists.

### ADR-012 — Local core, deferred private service (F2, High)

Status: accepted scope decision; supersedes mandatory web/DAL/worker/SQLite scope in ADR-001/006 and narrows ADR-007. Context: 32 P3 hours could not credibly cover lifecycle plus a secure multiuser service. Alternatives: keep breadth and reduce tests (rejected); replace the product with a mock (rejected); retain meaningful local provenance/comparison and defer service infrastructure. Decision: local issuer/governance/verifier/comparison CLIs, small viewer, one fictional issuer, salary/fee/employer comparison; accounts, grants, hosted private cases, durable queues and automated private backups deferred. Retained app-managed files stay encrypted/owner-only with cleanup; explicit exports disclose private material. API/database/security specifications remain mandatory activation gates, not core scaffolding.

Consequence: 136 mandatory hours + 24 reserve; core freeze 9 December. Midnight needs early completion by 6 December plus separately confirmed extra capacity; baseline does not depend on it. Full adoption platform remains a future product direction. Validation: capacity/re-estimation at P1/P2, absence of deferred routes/dependencies, local privacy tests, complete reproducible real-chain demo. No public competition requirement is removed.

### ADR-013 — Measured Ed25519 rejection profile (F3, Medium)

Status: accepted amendment to ADR-003. Context: valid-length malformed scalars/points and runtime exception behavior were not explicit. Alternatives: trust happy-path vectors alone; implement curve math; use vetted primitives and an adversarial differential corpus. Decision: TypeScript signs, Aiken independently reconstructs digest/verifies identical signature; require rejection of S >= L, invalid/noncanonical/small-order points/keys and malformed input. Normalize exceptions fail-closed, distinguish unavailable crypto, and record raw runtime behavior. No bespoke curve implementation or off-chain-only workaround for on-chain acceptance differences. Validation: full P1.1 corpus, key round trips, valid vectors and exception/error-path tests. Consequence: unresolved native verifier incompatibility blocks protocol freeze; this decision asserts requirements, not current library compatibility.

### ADR-014 — Normative v1 input profile and intermediate vectors (F4, Medium)

Status: accepted amendment to ADR-003/005. Context: widths were fixed but JSON/decimal/time/UTF-8 boundaries remained partly implicit. Alternatives: accept/coerce arbitrary strings/numbers; specify one strict transport profile. Decision: exact ASCII unsigned grammar and field ranges, bigint without Number conversion, strict UTF-8/duplicate-aware JSON, schema validation before JCS, exact millisecond UTC timestamps, byteLength equality, fixed binary consumption and rejection of unsupported labels/fields. Ordinary valid JSON formatting may vary before JCS; canonical artifact bytes may not. All intermediate bytes/digests, enrollment and asset-name domains enter golden vectors. Consequence: accepted input set is narrower; no intended change to the original fixed header/commitment formulas. There are no deployed v1 artifacts to migrate. P1.1 vectors must demonstrate this; P1.2 later fixes full Plutus codecs.

### ADR-015 — Fresh-key recovery with bounded authenticated history (F5, Medium)

Status: accepted amendment to ADR-004. Context: incrementing an epoch could reauthorize stolen key material. Alternatives: unbounded on-chain key blacklist; epoch-only recovery; immediate contract inequality plus governed historical checks. Decision: rotate both keys; contract rejects either unchanged immediate key; governance tool refuses any prior key reuse, checks complete authenticated history and retained known-compromised records, and requires new-key/new-wallet possession. Bound scan to 256 registry transitions; incomplete/stale/over-limit history blocks signing. Independent verifier flags compromised-key reuse under higher epochs, or unknown when history is incomplete. No growing on-chain blacklist.

Consequence: global historical freshness is a governance/tool/verifier guarantee, not a claim that the contract independently reads all history. Compromised governance can bypass its tool; that trust risk already requires a new explicit root. Operational bound suits one synthetic issuer and requires review if exceeded. Validation: contract current-key tests; three-epoch historical reuse, stale/missing/cyclic/over-limit history and successful recovery tests; separate enforcement evidence. No datum growth or signed-byte change.

### ADR-016 — Public identity, private associations and scoped caches (F6, Medium)

Status: accepted amendment to ADR-006/007, activation deferred with the service. Context: global uniqueness on a case-owned document obstructed independent imports; content-only report caching omitted authorization context. Alternatives: global private deduplication with complex permissions; independent case artifacts. Decision: globally unique public_documents by deployment/policy/name; case-owned documents reference them with case-scoped uniqueness. Private versions/artifacts/reviews/cache never cross cases. Core uses memory-only per-run cache; future persistent cache includes case, ordered inputs and full configuration, with authorization on every lookup and isolated deletion. Validation: identical imports across two owners and two same-owner cases, cross-case ID/cache denial, grant revocation/deletion races and unaffected independent copies. Consequence: more private copies, simpler isolation; no migration exists yet.

### ADR-017 — Protect login before authentication (F7, Medium)

Status: accepted amendment to service API/security requirements; activation deferred. Context: session exchange exemption could be read as exempting origin/CSRF. Alternatives: SameSite-only login; authenticated-session requirement (impossible for first login); bound pre-session CSRF plus exact origin. Decision: session exchange omits only prior authentication; require pre-session-bound CSRF header, exact configured Origin, strict bounded JSON/content type and no cross-origin credentialed CORS. Consume one-use login token atomically, invalidate pre-session/presented session and create new session/CSRF; rotate on privilege change. Validation: cross-origin login using credentials controlled by the attacker, null/missing/spoofed origins, content types/preflight, fixation, replay/concurrency, positive login and subsequent-write checks. No login endpoint is part of the mandatory core.

### ADR-018 — Reproducible script artifacts and policy derivation (F8, Low)

Status: accepted amendment to ADR-002/009. Context: hashes/source links alone do not supply the full reproducible policy derivation contract. Alternatives: trust hosted policy IDs; release complete source/toolchain and script/parameter artifacts. Decision: retain source revision/tree digest, compiler/checksum/flags/locks, blueprint, Plutus version, unapplied/applied serialized bytes with explicit wrapping, typed ordered parameter values/encodings, output hashes/addresses and chain receipts. Pin release manifest independently of bundles. Validation: P1.2 schema completeness; P2/release clean build and two documented parameter/hash derivation routes; altered parameters/order/version/wrapping fail. Consequence: artifact work is core; checksums identify bytes but do not certify issuer identity or provider honesty.

### ADR-019 — P1.1 native Ed25519 and strict byte checks

Implemented locally on 18 November 2026 as required by ADR-013 and ADR-014. Use Node's OpenSSL-backed ordinary Ed25519 and Aiken's native verifier for the signature equation. Both boundaries check raw widths, canonical compressed point encodings, small-order encodings and scalar range. The finite small-order y table comes from [libsodium 1.0.18](https://raw.githubusercontent.com/jedisct1/libsodium/1.0.18/src/libsodium/crypto_core/ed25519/ref10/ed25519_ref10.c). The scalar and field bounds follow [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032). No curve arithmetic was added. The off-chain JSON parser accepts only the flat string/null objects defined for P1.1. Metadata uses fixed sorted ASCII keys and ECMAScript string/null serialization to produce its RFC 8785 representation. Lifecycle and deployment validation have their existing later gates.

The project owner superseded the local 19 November start restriction for P1.1. Subsequent milestones proceed when acceptance and their applicable authorization are in place. The organizer's published schedule is a separate eligibility consideration.

### ADR-020 — P1.2 canonical Data and reproducible manifest ABI

Accepted for local P1.2 on 18 November 2026. Preserve every v1 datum/redeemer tag and field order and all P1.1 signed bytes. Use the bounded Plutus `serialiseData` CBOR profile in BLOCKCHAIN.md. Decode typed ledger Data using Aiken's checked `expect` cast with explicit width/range checks. Keep the marker variant order independent of standard Option. The manifest fixes the ABI in dependency order with explicit constructor-0 seed and asset parameters. The seed parameter agrees byte-for-byte with stdlib OutputReference. Validate canonical JSON, artifact checksums, script wrapping, blueprint schema references, and the consistency of ordered parameters and identifiers. There is no release manifest until the P2/release evidence exists.

Select Preprod with the already proposed Mesh Blockfrost provider route. Use a CIP-30-capable Preprod wallet in P2. Keep provider credentials and wallet secrets outside the repository. Changing the actual provider/wallet after compatibility testing requires evidence. P1.2 adds no SDK or wallet dependency. [Mesh provider docs](https://meshjs.dev/providers/blockfrost) · [CIP-30](https://cips.cardano.org/cip/CIP-0030)

### ADR-021 — P2.1 immutable registry pilot and local artifact evidence

Accepted for the authorized local pilot on 18 November 2026. Build four Plutus V3 templates with the existing P1.2 ABI. The pilot supports bootstrap, issue, and revise. Registry spends, document revocation and unsupported purposes reject. Preserve ADR-011 and ADR-015 for the separately authorized lifecycle work. Use enterprise script addresses and check uniqueness by payment credential or selected NFT so an altered stake credential or token diversion cannot satisfy a state transition. Require distinct governance and issuer signer hashes at bootstrap. Source and synthesized proof vectors preserve P1.1 signature and commitment rules.

Use checked reference input identity, not a provider verdict, on-chain. Keep separate local and release evidence. The local build independently checks V3 language-tagged script hashes and CIP-19 enterprise addresses against Aiken. It records source and artifact digests and uses only synthetic parameters. Network receipt, wallet compatibility, live ledger execution limits and the release manifest remain P2.2/P2.3 gates. [CIP-19](https://cips.cardano.org/cip/CIP-0019) · [Aiken language tags](https://aiken-lang.org/fundamentals/what-i-wish-i-knew)

### ADR-022 — P2.2 unsigned Preprod adapter and Mesh SDK

Use `@meshsdk/transaction` and `@meshsdk/core-cst` 1.9.1. The installed upstream dependency graph initially reported an `ip-address` advisory. Pin the transitive package to 10.7.6 and retain the exercised lockfile. TypeScript checks project source in strict mode. Declaration checking is skipped for third-party declarations with unresolved upstream type references. Runtime and serialization behavior are covered by the protocol suites.

Koios Preprod API v1 is the fixed provider for this path because it returned live magic-1 network parameters, historical references, UTxOs and datum bytes without credentials. Blockfrost returned HTTP 403 without a project ID. Ogmios transaction evaluation is a separate RPC from submission. The application exposes only unsigned evaluation on the pinned Preprod origin. The evidence sample is third-party read-only data. [Koios API](https://www.koios.rest/api.html) · [Ogmios evaluation](https://ogmios.dev/mini-protocols/local-tx-submission/#evaluating-transactions)

Normalize Aiken's script byte string once for ledger hashing and use the double-wrapped transport representation at Mesh APIs that decode the outer layer. Decode the resulting transaction to check that its script witness contains the exact single-wrapped ledger bytes. The unsigned builder uses two explicit, disjoint, confirmed lovelace inputs and a bounded validity interval. Fee calculation includes a conservative two-witness byte allowance. The final CBOR checks use no payment private keys, no mock signatures, and no metadata. Live owner review remains gated on approved funding and a successful live node evaluation.

For the dedicated Preprod environment, generate three distinct synthetic Ed25519 roles with CryptoKit and keep their private material in the local login Keychain. Use separate enterprise payment addresses for faucet funding and keep the document key separate. Derive and validate the public profile before funding. Discover only outputs for the two profile addresses, then resolve and verify candidates by explicit reference. The deployment ID stays stable across funding retries. The enrollment proof and scripts depend on the selected seed. Wallet setup and discovery do not change the protocol or authorize transaction signing.

On 18 November 2026, the owner requested more review time after two unsigned candidates expired. Keep the 600-slot default and allow an explicit 3,600-slot Preprod review window for unsigned bootstrap preparation. The selected interval is checked against the serialized body and the post-evaluation tip. A longer validity interval gives the owner more review time while the live inputs and protocol parameters still require rechecking before any approved signing or submission.

The same bounded opt-in applies to the refreshed unsigned first issuance at the owner's request. The review window is an option on transaction construction, outside the document header. Reuse the detached proof only after reconstructing the exact signed header and verifying it against the current registered issuer key. Confirm the new body hash, fresh funding and registry references, fees, and evaluation before payment signing review.

### ADR-023 — Pin the first-issuance CLI to the immutable Preprod pilot

Use the reviewed bootstrap trust root and first-issuance anchor from code and derive all script identities from the pinned blueprint. Validate both historical mint transactions and current singleton states through Koios. Resolve the issuer document key from the authenticated registry and the signed message from the current datum and historical redeemer. Aiken replays both mints as a second implementation of the on-chain checks. The CLI uses the preserved encrypted local opening and returns unknown for missing, stale or inconsistent evidence or an unsupported successor. Hosted-provider trust, known transaction anchors and the local synthetic vault are explicit boundaries of this demo. Portable bundles and successor traversal remain later P2 work.

### ADR-024 — Review the revision header before building a live spend

Freeze the synthetic revision-2 PDF and random opening in the local vault, derive the v1 header from the authenticated revision-1 state, and reproduce the bytes and commitment with Python. The owner approves the detached header digest first. Quote the transaction at network execution limits before that approval and defer any exact body and main evaluation until the reviewed issuer-document proof exists. Reuse the existing pilot validator and mint identity. Derive the spend redeemer index from ledger input order, including output-index order for inputs that share a transaction ID. Three evaluators must agree on the actual unsigned body before payment review.

The verifier walks spent predecessors from the current singleton to the pinned first mint, under the immutable registry. Bound this walk to 256 distinct successor transactions. A historical signature and PDF can remain valid while the current-state result is superseded. New deployments and key-rotation history remain Phase 3.

### ADR-025 — Bounded revision review time and fee reserve after expiry

The locally signed revision-2 body expired before separate broadcast approval on 27 November 2026. For the fresh **unsigned** revision-2 candidate, use an explicitly bounded 7,200-slot review interval and reserve 320 bytes in the revision-spend fee calculation for complete payment-witness serialization. Keep bootstrap and first issuance on their existing 600/3,600-slot choices and 220-byte reserve. This is a transaction-construction choice: the fixed document header, detached Ed25519 signature, datum/redeemer wire formats, scripts, registry and NFT are unchanged. The longer interval does not waive fresh-input or expiry checks at signing or broadcast, and the larger fee reserve is checked against actual tagged and untagged complete CBOR. Reject 7,201 slots and unsupported intervals; test no change to mint/issue fees and re-evaluate the exact new body in Scalus, Aiken and live Preprod Ogmios. New payment signatures and a separate broadcast approval are mandatory because the body bytes differ from the expired candidate.

### ADR-026 — Keep signed CBOR out of hosted evaluation before broadcast approval

The exact revision-2 signed CBOR was sent to public Koios Ogmios `evaluateTransaction` on 27 November 2026. That RPC is evaluation, not submission, and no `submitTransaction` call was made, but a hosted provider receiving a complete signed envelope could retain and submit it. This egress weakens the practical separation between local signing and owner-controlled broadcast. For subsequent reviews, evaluate the exact unsigned equivalent with the hosted provider and inspect the signed envelope using local Aiken/CBOR/signature tools. Record the payload and method of any provider call. A fresh chain-status check remains mandatory before separately approved broadcast. This process correction does not change the approved transaction body, cryptographic protocol or current owner authorization.

### ADR-027 — Phase 3 offline lifecycle cannot certify its own ledger history

On 30 November 2026 the new Phase 3 TypeScript lineage checker, Aiken lifecycle candidates, synthetic CLI and local AES-256-GCM vault passed initial local validation. None of these candidates are the contracts deployed in the completed Phase 2 Preprod pilot. Local signer arrays, registry references and wallet signatures in a portable bundle are self-asserted until independently reconciled with a pinned Cardano trust root and fresh confirmed chain state.

A SHA-256 checksum on a bundle detects unintentional changes but is not a third-party signature: an adversary can rewrite the bundle and recompute the checksum. The portable inspector now fails closed with `UNKNOWN` for locally consistent bundles rather than claiming `VALID`, `REVOKED`, or `COMPROMISED` without authenticated chain provenance; locally contradictory signatures/commitments and corrupted bundles can still be `INVALID`. Only the existing Phase 2 live verifier may claim confirmed current/superseded statuses for its pinned pilot. A future portable live verifier must authenticate every registry/document NFT, signer, transition, predecessor, chain confirmation and rollback.

The vault uses a separately held 32-byte key and AES-256-GCM with fresh nonces and case/object-specific AAD. A 0600 file key provider exists for synthetic testing, not as proof of implemented Keychain custody. Extra case metadata is encrypted rather than misrepresented as v1 canonical public metadata. Explicit private bundle exports are disclosures and cannot be remotely revoked; 7-day deletion requires a running sweep and does not erase copies. Do not claim untested PDF parsing sandboxing or production key management.

Phase 3 local test acceptance is distinct from the real recovery/revocation receipts and replacement-contract deployment demanded by ROADMAP/TESTING; those require separate owner approvals and must remain pending.

### ADR-028 — Separate offline Ledger 9 verification without weakening proof checks

The first P6 transaction harness generated and applied real versioned proofs locally, but its child verifier timed out after 45 seconds. Profiling showed the child repeatedly invoked `wellFormed` while searching thousands of possible proof-byte mutations. The timeout measured that adversarial-search algorithm, not normal proof verification. Increasing the timeout alone would hide the defect.

Keep a separate verifier process and the Ledger 9 defaults for contract proofs, native proofs, signatures and limits. Disable only balancing in the explicitly local harness because it has no wallet or DUST inputs. Test proof tampering by directly altering the versioned proof header and requiring canonical rejection, then cryptographically verify the untouched proof-bearing transaction exactly once. Retain a bounded 15-second child timeout. The accepted run verified deploy/register/fee-cap/revoke in 157ms inside a 320ms child process; proof generation remained the dominant 67.2 seconds.

Pin the December 2026 Ledger 9 stack and official Preprod endpoints in the isolated Midnight package, but fail closed without a Blockfrost Preprod project token. Local verification does not authorize or imply public-network signing, submission or confirmation. Public Phase 6 acceptance still requires owner-approved credentials, separate exact transaction approvals, accepted Preprod receipts and independent current-state reread. Ten moderate transitive advisories remain in the officially pinned SDK dependency graph; do not force npm's incompatible 4.x downgrade.

### ADR-029 — Preserve Preprod while adding a labeled Preview fallback

Blockfrost stopped accepting new accounts before PassageProof could create the approved Midnight Preprod project token. The official Midnight environment reference still requires Blockfrost credentials for Preprod, while its Preview RPC and indexer remain public and credential-free. On 3 December, read-only probes verified the current official Preview RPC, GraphQL indexer and faucet; the UniHack organizer explicitly lists either Preview or Preprod faucet tokens and test-network-only development.

Keep `preprod-config.mjs` unchanged and fail closed without its network-specific token. Add a separate `preview-config.mjs`, a distinct Keychain-backed Preview wallet and explicit network labels in evidence. Use the same officially supported Ledger 9 client set. Preview may provide additional public-network evidence, but cannot satisfy or be reported as Preprod acceptance. Require separate approval for every exact wallet signature and broadcast on either network.

Install a narrowly scoped container runtime only if it fits the optional-feature resource budget. The exercised choice is a separate Colima profile using Apple's Virtualization Framework, Docker runtime, no host mount, 2 CPUs, 4 GiB VM memory and a sparse 4 GiB disk. Bind proof-server 9.0.2 to loopback only and cap its container at 2 CPUs, 3 GiB memory and 256 processes. The optional feature remains omittable from the competition release candidate.

### ADR-030 — Require complete Preview wallet synchronization before transaction preparation

An initial read-only Preview run connected all three indexer clients in 4.3 seconds, then stopped while the node client was still initializing. Wallet SDK logs consequently reported WebSocket normal closures and a fatal initialization message even though the process had already printed a connectivity result. A socket-ready checkpoint is insufficient public-network compatibility evidence.

Require the WalletFacade itself to reach `isSynced=true` under a bounded run before preparing faucet-dependent DUST work. Use the current official Preview HTTP indexer, its documented `/api/v4/graphql/ws` subscription route, the Preview RPC converted to WebSocket as specified by the wallet guide, Wallet SDK 2.0.1 and the loopback proof server. The accepted read-only run completed in 597.4 seconds, used 1.009 GB peak RSS and zero swaps, and stopped cleanly without the premature-closure errors. It derived keys from the Preview Keychain item in memory, printed only address fingerprints, zeroed seed buffers, and did not sign or submit. Full sync is network compatibility evidence only; it is not funding, DUST, contract, proof-transaction, revocation or Preprod acceptance.

### ADR-031 — Separate DUST intent estimation from signing and submission

The official Preview faucet issued 5,000 tNIGHT in transaction `00341430f8f00006e6f7d0ccc7c1b710b7c85bbc1e974a38c4447c932a54d90d25`. Wallet SDK 2.0.1 independently observed `5000000000` raw NIGHT and one unregistered output. Treat the faucet page as a receipt and the positive SDK balance as funding evidence; neither is a DUST registration or contract receipt.

Use the SDK's observation-only `estimateRegistration` before seeking authorization. Do not call `registerNightUtxosForDustGeneration` during preparation because that method builds and signs the registration transaction through its callback. The read-only estimate identified input `e2f1fb4ec7317792fd1ce848e21e05c00d07b98934c0b8cc5221e0310353d4ef#0`, value `5000000000`, the dedicated wallet and DUST-receiver fingerprints, and a fee of `661713259935196` raw DUST units; projected generated DUST already exceeded the fee. It completed in 717.9 seconds at 423.8 MB peak RSS with zero swaps. Require an exact approval before invoking the signing callback, then a separate approval before submitting the resulting immutable signed transaction. A fee estimate is time-dependent and not the final transaction hash or acceptance evidence.

## Official-source verification register

Checked through web tools during Phase 0 on 16–17 November 2026. A read source supports the listed capability only; it does not validate our implementation, guarantee availability, or pin a compatible dependency set. These links were read, not merely guessed. No external APIs were invoked with credentials and no dependencies were installed.

| ID | Source | Verified fact / limit |
| --- | --- | --- |
| S01 | [UniHack organizer](https://www.coinceylon.com/unihack2026/) | Weights, deadline, open-source/license/video requirements and 2–5 same-university team rule; registration and exact submission cutoff unconfirmed |
| S02 | [Cardano networks](https://developers.cardano.org/docs/get-started/testnets-and-devnets/) | Separate test networks and Preprod/Preview magic; no availability/funding claim |
| S03 | [Aiken validators](https://aiken-lang.org/language-tour/validators) | Mint/spend handlers and validator parameters; our scripts remain uncompiled |
| S04 | [Aiken crypto](https://aiken-lang.github.io/stdlib/aiken/crypto.html) | SHA-256 and Ed25519 verification primitives; budget/encoding must be tested |
| S05 | [Aiken tests](https://aiken-lang.org/language-tour/tests) | Unit/property testing available; no tests yet executed |
| S06 | [Aiken + Mesh example](https://aiken-lang.org/example--hello-world/end-to-end/mesh) | Documented integration path, not compatibility proof for this project |
| S07 | [CIP-30](https://cips.cardano.org/cip/CIP-0030) | Wallet bridge and coarse mainnet/testnet network identifier |
| S08 | [CIP-31](https://cips.cardano.org/cip/CIP-0031), [CIP-32](https://cips.cardano.org/cip/CIP-0032) | Reference inputs and inline datums; authenticate reference assets explicitly |
| S09 | [Mesh Blockfrost provider](https://meshjs.dev/providers/blockfrost) | Supported provider integration; historical read coverage for our verifier still to test |
| S10 | [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032), [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785) | Standard Ed25519 and JSON canonicalization, not our application protocol |
| S11 | [SLBFE agency search](https://applications.slbfe.lk/feb/la/la_main.asp?LID=1) | Authoritative agency lookup surface exists; no official API, signer binding or job/visa authenticity established |
| S12 | [Midnight release overview](https://docs.midnight.network/relnotes/overview), [matrix](https://docs.midnight.network/relnotes/support-matrix), [ledger upgrade](https://docs.midnight.network/relnotes/ledger-9) | Recent ledger 9 changes and documented candidate version set; runtime/prover feasibility untested |
| S13 | [Compact standard library](https://docs.midnight.network/compact/standard-library/exports) | Typed persistent commitment primitive; no equivalence to a custom raw-byte SHA construction assumed |
| S14 | [Private-contract guide](https://docs.midnight.network/guides/build-a-private-smart-contract), [witness guide](https://docs.midnight.network/guides/private-state-witnesses) | Private witnesses/local proving model; tutorial explicitly warns about obsolete ledger-8 versions |
| S15 | [Next.js data security](https://nextjs.org/docs/app/guides/data-security) | Server data-access boundary and safe client exposure guidance |
| S16 | [PDF.js](https://mozilla.github.io/pdf.js/), [SQLite pragmas](https://www.sqlite.org/pragma.html) | PDF parsing platform and explicit DB configuration; selected versions untested |
| S17 | [OWASP upload risks](https://owasp.org/www-community/vulnerabilities/Unrestricted_File_Upload), [LLM injection guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) | Threat references; no project security certification |
| S18 | [Apache-2.0 license](https://www.apache.org/licenses/LICENSE-2.0) | Official license text source; LICENSE file/public repository to add after approval |
| S19 | [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Read for P0.1: login CSRF, pre-session and origin/token defenses; project controls remain untested |
| S20 | [CIP-57 blueprint](https://cips.cardano.org/cip/CIP-0057) | Read for P0.1: blueprint/parameter metadata supports reproducibility; does not authenticate a deployment |

One attempted old Midnight reference URL was inaccessible; the current standard-library route and release matrix above were found and read instead. The source register does not depend on that failed URL. Current official pages can change: recheck version-sensitive material at the relevant implementation gate.

## Unresolved choices to resolve in order

1. Actual developer availability and exact deadline cutoff. P1.1 approval and registration are recorded in PROJECT_STATUS.md.
2. P1: compatible Node/Aiken/stdlib/test runner/strict JSON-JCS/crypto profile and full artifact schema. Mesh/provider/wallet at P1.2/P2; browser later. SQLite/auth dependencies are deferred. No unresolved cryptographic mismatch may pass P1.1.
3. P2: provider historical-data support, transaction costs/budgets, faucet/availability, and independent-verifier trust/read configuration.
4. P3: tested local encryption/owner permissions/export/cleanup, authenticated recovery history and public-journal restart. Hosting/role provisioning/private DB backup are deferred activation gates.
5. P4: actual model/provider, supported API, retention terms, budget and measured evidence accuracy.
6. P6 only: current Compact/prover/network versions, local hardware fit, actual proof latency and go/no-go.

These are bounded validation tasks, not reasons to invent capabilities or overbuild multiple implementations.

## Change log

| Date | Change | Evidence/impact |
| --- | --- | --- |
| 2026-11-16 | Inspected empty workspace and began official-document review | No existing application, parent AGENTS instructions found, or Git repository; architecture created from first principles |
| 2026-11-17 | Drafted protocol, product, security, data/API, phased acceptance and agent handoff | Design only; approval and implementation pending |
| 2026-11-17 | Review clarified immutable-script pilot replacement, registry value/input invariants, and signature lookup across revocation | P3 must repeat the core slice on changed scripts; old receipts cannot validate a new deployment |
| 2026-11-17 | Completed Phase 0 documentation integrity checks and manual architecture review | Requested files/links/Markdown structure pass; no functional implementation tested; waiting for architecture approval |
| 2026-11-17 | Recorded the owner's approval of the protocol foundation for P1.1 and checked official tool releases | P1.1 implementation opens 19 November. Version candidates await installation and compatibility tests |
| 2026-11-17 | P0.1: ADR-011–018 amend all eight review findings, canonical/crypto/lifecycle rules, deployment artifacts and local-core scope | Documentation changes with corresponding test requirements; actual doc results in PROJECT_STATUS; no implementation or phase advancement |

Append future decisions and their test/evidence impact here; update the actual phase/next task only in PROJECT_STATUS.md.


### ADR-019 — Phase 4 parallel development and bounded local model

Accepted by project owner for local P4 development on 30 November 2026 while P3 live deployment is blocked. Live P3 acceptance is not waived; no later phase is automatically authorized. Choose local Ollama Qwen2.5 0.5B over hosted API to minimize exposure, cost and storage (397,821,319 bytes). Use structured output with a restricted selection of evidence-backed review questions; deterministic arithmetic and extraction remain authoritative. This is an intentionally narrower AI capability, not arbitrary clause extraction or generated legal conclusions. The parser is pinned PDF.js under macOS sandbox-exec, tested with read/write/network denial; no cross-platform claim or full native-memory/CPU quota proof. Sources: https://docs.ollama.com/capabilities/structured-outputs ; https://docs.ollama.com/api/generate ; https://ollama.com/library/qwen2.5 ; https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html . Actual real-model evaluation, dependency/secret scans and independent reviewer requirement are recorded in evidence/p4 and PROJECT_STATUS.md.
