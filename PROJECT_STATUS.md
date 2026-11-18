# PassageProof — project status and handoff

**Single source of truth for progress.** Updated: 18 November 2026 (Asia/Colombo). Team: two university students, Team Lunafy. Deadline: 15 December 2026; internal readiness target: 14 December, 18:00 Asia/Colombo. Exact organizer submission cutoff/timezone remains unconfirmed.

## Current state

- Current task: **P2.2 unsigned bootstrap is blocked on Preprod faucet funding.** The dedicated public identity configuration is verified. The live read adapter and local unsigned builder passed their checks.
- Authorization: the owner authorized immediate local work through unsigned P2.2 bootstrap on 18 November and removed the local calendar gate. Explicit approval is required before signing or submitting transactions. The organizer's published competition window remains a separate eligibility question. Future phases follow verified prerequisites and applicable authorization.
- UniHack registration: **successful**, Team Lunafy reference `UH26-FFYM2X`, as supplied by the project owner on 17 November 2026. The official organizer page confirms the build dates. The individual receipt was not independently retrieved.
- Implementation: P1 protocol codecs and cryptography plus locally tested Plutus V3 pilot bootstrap, issuance and revision. Registry lifecycle and document revocation are disabled in the pilot. P2.2 adds Preprod reads and an unsigned bootstrap builder. No live PassageProof transaction, deployment or proof evidence exists.
- Workspace: `/Users/lenujan/Projects/Lunafy/PassageProof`, local Git initialized on branch `main`. P1.1 baseline commit is `69889880978adb89404a85f27cecb986cfae9d0c`. P1.2 baseline commit is `b77b5be8ca6e4dd71e5851ad8f9677ab36df8f10`. P2.1 baseline is `3bc28518c08c8dd108058f09317569b997eb687d`. P2.2 baseline is `34fb9a33877cbb83d9122e8f5b8f11591136cd89`. The funding-preparation evidence is recorded below. No remote is configured.
- Apache-2.0 LICENSE is present. Public repository, video, project submission receipt and deployed addresses are pending.

## Phase ledger

| Phase | Planned outcome | Actual status | Evidence |
| --- | --- | --- | --- |
| P0 | Architecture and resumable handoff, including P0.1 remediation | P0.1 specifications/test requirements updated; documentation validation passed; runtime controls unverified | 13 Markdown files, ADR-011–018 and finding-to-test mapping |
| P1 | Pinned foundation and crypto/codec vectors | P1.1 baseline committed. P1.2 accepted locally | 134 TypeScript tests, 107 Aiken checks, independent fixture reproduction and source scan |
| P2 | Real Preprod issue → verify → revise vertical slice | P2.2 baseline committed. Dedicated identities verified, live unsigned candidate blocked on Preprod faucet inputs | 201 Aiken and 163 TypeScript checks, live Preprod read evidence and synthetic independent CBOR evaluation |
| P3 | Key/document lifecycle and local confidentiality | Not started; multiuser/private service persistence deferred | None |
| P4 | Evidence-grounded AI comparison | Not started | No parser/model/evaluation runs |
| P5 | Usable core and adoption evidence | Not started | No interviews/usability evidence |
| P6 | Optional real Midnight fee-bound proof | Not started; gated on core acceptance | No Compact code, proof server, or proof transaction |
| P7 | Tested public release, video and submission | Not started | None |

The planned schedule, effort, phase tests and completion conditions are in [ROADMAP.md](docs/ROADMAP.md). Do not change a status because its planned date has arrived.

## Completed observations and design artifacts

- Read-only inspection confirmed the workspace was empty and not a Git repository. The failed Git-status command establishes absence of Git here, not a repository test failure.
- Read official UniHack, Cardano, Aiken, CIP, Mesh, Midnight, SLBFE and supporting technical sources. Sources and limitations are in [DECISIONS.md](docs/DECISIONS.md#official-source-verification-register). Documentation capabilities are not integration evidence.
- Documented the complete product/MVP, component/data boundaries, exact proposed signed bytes, four Cardano script templates, issuer lifecycle and independent verifier, private storage/API, evidence-based analysis, optional real Midnight proof, tests and phased delivery.
- Manual architecture review clarified pilot-to-final deployment replacement for immutable scripts, registry deposit/input invariants, historical signature resolution across revocation, and Markdown table formatting. Changes are recorded in DECISIONS.md.
- P1.1 has local cryptographic test evidence. Testnet connectivity, faucet funds, wallet compatibility, provider history, transaction costs, validator execution budgets, model accuracy and proof feasibility remain unmeasured.

## P0.1 security remediation

Owner authorized documentation corrections only. Review finding IDs below follow the eight numbered remediation requirements. **Specification addressed** means normative rules and corresponding future tests exist; it does not mean a vulnerability was fixed in running software or a control passed tests. Runtime implementation is absent.

| ID / severity | Specification correction | Test requirement / gate | Design status |
| --- | --- | --- | --- |
| F1 High | Issuer withdrawal requires Active/safe/current signer; governance branch works with restricted registry; terminal immutable tombstone | Positive/adversarial revocation matrix and real branch receipts, P3 | Specification addressed; runtime unverified |
| F2 High | Local CLI/viewer core; accounts/grants/private service/queues deferred; retained file protections mandatory | Capacity review, local privacy tests and reproducible core demo; 136 hours + 24 reserve | Specification addressed; capacity/estimates unvalidated |
| F3 Medium | Strict Ed25519 rejection/exception profile; TypeScript signs, Aiken reconstructs/verifies same bytes | Invalid scalars/points/keys, runtime comparison and fail-closed behavior, P1.1 | Specification addressed; compatibility unverified |
| F4 Medium | Exact decimal/bigint/UTF-8/time/JSON/JCS/byte-length/trailing-input profile | All intermediate golden bytes/digests and boundary/substitution tests, P1.1 | Specification addressed; runtime unverified |
| F5 Medium | Both immediate keys change on-chain; bounded complete-history checks prevent older reuse in supported recovery tools | Contract + governance/verifier reuse/missing-history tests, P3 | Specification addressed; governance trust remains |
| F6 Medium | Public identity separate from private cases; run/case-scoped caches and deletion | Local run isolation; identical multi-case imports/access/deletion before deferred service activation | Specification addressed; runtime unverified/deferred |
| F7 Medium | Login exempts only prior authentication; pre-session CSRF/origin/JSON/CORS/session rotation | Cross-origin/fixation/concurrency and positive login before service activation | Specification addressed; endpoint deferred |
| F8 Low | Complete script/source/tool/parameter/Plutus artifacts and independent derivation | Manifest schema P1.2; clean builds/independent policy IDs P2/release | Specification addressed; reproducibility unverified |

Normative owners: [BLOCKCHAIN](docs/BLOCKCHAIN.md), [SECURITY](docs/SECURITY.md), [ROADMAP](docs/ROADMAP.md), [API](docs/API.md), [DATABASE](docs/DATABASE.md), [AI_SYSTEM](docs/AI_SYSTEM.md). Required evidence is mapped in [TESTING](docs/TESTING.md#p01-finding-to-test-traceability); rationale/compatibility in ADR-011–018 in [DECISIONS](docs/DECISIONS.md#p01-security-remediation-decisions). Original fixed commitment/header formulas are preserved; stricter inputs and lifecycle rules are not yet a frozen/tested v1 release.

Files modified for P0.1: `AGENTS.md`, `PROJECT_STATUS.md`, `README.md`, and all ten existing `docs/*.md` files. PRODUCT/ARCHITECTURE/README/AGENTS changed only to reconcile mandatory/deferred scope and handoff. No files added, no code, dependencies, Git initialization, wallets, transactions, deployment or publication. No runtime tests or secret scan were run for P0.1.

Historical P0.1 readiness: documentation prerequisites passed. The owner superseded the local 19 November start restriction on 18 November. Completion/freezing still requires an exercised compatible toolchain, cross-runtime/encoding tests and actual secret scan. A native verifier/profile mismatch blocks P1.1 completion; do not waive it. No P1.2 or later work is authorized by this remediation. Remaining risks: governed historical key freshness, provider completeness/truth/freshness, native crypto compatibility, script cost/parameter reproducibility, local parser confinement, opening/key loss and unconfirmed human capacity/cutoff. These are explicit future validation gates, not silently resolved claims.

## Validation evidence

| Check | Actual result | Scope |
| --- | --- | --- |
| Workspace inspection | Empty directory observed; `git status` returned “not a git repository” | Read-only starting-state inspection |
| Official documentation | Read through web tools during 16–17 November 2026 | Capability/reference research; see source register |
| Required file, local-link, code-fence and table validation | PASS, exit 0: all 13 requested files; no extra files; nonempty documents, local targets/anchors and Markdown structure valid. Executed the Python 3 stdlib recipe in [TESTING.md](docs/TESTING.md#phase-0-documentation-check) on 17 November 2026 | Documentation only; no installed packages |
| Cross-document architecture review | Completed; product constraints, byte/data/API boundaries, lifecycle, immutable deployment handling, phase gates and truthful claims reviewed; corrections applied | Specification review, not a cryptographic/security audit |
| Phase 0 application/Aiken/Compact/E2E tests | Not run during architecture | P1.1 local evidence follows separately |
| P0.1 documentation integrity and static consistency | PASS, exit 0: 13 files, 52 local links, fences/tables; 8 finding mappings/8 remediation ADRs; 136+24=160 hours; 5 field-width totals; obsolete rules absent | Executed TESTING.md's Python 3 stdlib recipe; no runtime security assurance |
| P0.1 manual cross-document review | Completed: authority branches, distinct-epoch recovery, canonical boundaries, core/deferred scope, retained privacy, phase/approval gates and competition requirements reconciled | Specification review only; tests for these controls are future requirements |

P0.1 validation environment: existing Python **3.14.7**, local macOS workspace; no install. Executed the documented `python3 - <<'PY'` recipe from TESTING.md (loaded into Python with `exec(compile(...))`) at **2026-11-17 11:36:12 UTC / 17:06:12 Asia/Colombo**, exit 0. Captured output:

```text
PASS: 13 requested files; 52 local links; fences/tables valid
PASS: 8 finding mappings; 8 remediation ADRs; 136+24=160 hours; 5 protocol width totals; obsolete rules absent
```

Uncommitted documentation snapshot SHA-256: `3c51f7b5cefa475b957c9adf1e2cdf6a685af9af72afbe4da5179208eeea53e2`. This hashes the newline-terminated, sorted list of `<relative-path> <SHA256(file bytes)>` for the 12 Markdown files excluding this status file, avoiding a self-referential hash. At the time of the P0.1 snapshot Git was uninitialized and the strict inventory found no implementation files. P0.1 performed no runtime tests or secret scan. These checks validate documentation structure/arithmetic/traceability, not security implementation.

## P1.1 toolchain preflight

Before the owner changed the local start policy on 18 November 2026 (Asia/Colombo), reviewed the P0.1 requirements and reran the documentation recipe in [TESTING.md](docs/TESTING.md#phase-0-documentation-check), exit 0. Host: Darwin arm64. `node --version` returned `v22.22.2`, `npm --version` returned `10.9.7`, and `git --version` returned `2.54.0 (Apple Git-157)`. Aiken was absent from PATH and `git status --short --branch` confirmed the workspace is still uninitialized. This was the read-only preflight. The exercised versions and results below supersede its candidate observations.

Checked on 17 November 2026. These are version candidates for the first install and compatibility run.

| Tool | Verified candidate | Evidence |
| --- | --- | --- |
| Node.js and npm | Node.js 24.22.3 LTS with npm 11.19.1 | [Node.js release](https://nodejs.org/en/blog/release/v24.22.3) and [official distribution index](https://nodejs.org/dist/index.json) |
| TypeScript | 7.0.2 | [Microsoft release](https://github.com/microsoft/TypeScript/releases/tag/v7.0.2) and [npm package metadata](https://registry.npmjs.org/typescript/latest) |
| Aiken | 1.1.24 with a release binary for Apple Silicon | [Aiken release](https://github.com/aiken-lang/aiken/releases/tag/v1.1.24) |
| Aiken stdlib | 4.0.0 declares compiler `v1.1.24` and Plutus V3 | [Tagged package manifest](https://raw.githubusercontent.com/aiken-lang/stdlib/v4.0.0/aiken.toml) |

Host observations: Apple Silicon macOS, Node.js 22.22.2 and npm 10.9.7 already available, and Aiken unavailable on PATH. `git status --short --branch` confirms Git initialization is pending. No project toolchain was installed or pinned, and no protocol tests or secret scan were run. Recheck the release metadata when the build window opens, then verify the selected combination with an actual install, compilation and test run.

## Risk register and earliest resolution gates

| ID | Risk / current evidence | Priority | Owner / gate | Response and completion signal |
| --- | --- | --- | --- | --- |
| R01 | P1.1 local Aiken/stdlib/Node passed; Mesh/wallet/ledger compatibility untested | High | A, P1/P2 | Pin versions; shared vectors; evaluate and confirm actual transactions |
| R02 | State-token/initial-mint/serialization bugs or execution budget overrun | High | A + B review, P2 | Adversarial tests, size/budget measurements, independent verifier; never remove security checks to fit |
| R03 | Chain provider may lack historical reference inputs; outage/quota/faucet delay | High | A, P2 | Test exact reads early; documented alternative provider/node; unknown/stale states and recorded honest demo fallback |
| R04 | Issuer onboarding is centrally governed, not official identity verification | High | Both, P0 onward | Demo-only identities; scoped evidence UI; no endorsement claims; production onboarding outside deadline |
| R05 | Compromised/lost keys or governance root | High | A, P3 | Separate local keys; tested suspend/rotate/unsafe marker; disclose no governance-key recovery |
| R06 | Private data leakage through chain/logs/files/exports or object authorization | Critical | B + A review, P2/P3 | Full transaction/log inspection, encryption and IDOR/purge/restore tests; synthetic-only scope |
| R07 | AI/parser hallucinations, inaccurate spans, poor PDF extraction | High | B, P4 | Narrow English text-PDF scope, validated evidence, held-out evaluation and explicit partial results |
| R08 | Midnight recent ledger changes, proving resource needs and proof latency | High, optional | A, P6 only | Current version matrix; 4-hour compatibility gate; 12-hour total cap; defer by 9 December if incomplete |
| R09 | Two developers may lack the revised 160 mandatory/contingency hours | High | Both, P1/P2 | Confirm capacity; 136 core + 24 reserve; re-estimate after foundation/first transaction; Midnight needs extra capacity |
| R10 | Adoption depends on participating issuers; no partner/user validation | High | B, P5 | Clearly labeled payer/adoption hypotheses and synthetic usability research if authorized/available |
| R11 | Local private-file permissions/encryption/export/cleanup untested; service DB/hosting deferred | Medium | B, P3 | Test local boundaries; no private HTTP routes; full auth/DB/backup gates before deferred activation |
| R12 | Exact submission cutoff remains unconfirmed. Owner supplied successful registration and the organizer lists 19 November as the build start | Medium | Team leader, before submission | Confirm exact submission cutoff with organizer |
| R13 | AI provider, documented API, retention behavior and monetary budget unselected | Medium | B, P4 | Paid inference disabled until configured; real evaluated request or honest deterministic-only scope |
| R14 | Public testnet reorg/reset or stale evidence near deadline | Medium | A, P2/P7 | Pin network/deployment, reconcile current chain, re-record actual receipts if reset; label recordings |

<a id="exact-next-implementation-task--p11-starts-19-november"></a>
## P1.1 implementation and acceptance

Completed **18 November 2026 (Asia/Colombo)**, Darwin arm64, local branch `main` with no commit. Toolchains were installed into ignored `.toolchains/`. Node, Aiken and Gitleaks release archives passed their published SHA-256 checks. Both dependency lockfiles are present.

| Tool | Exercised version |
| --- | --- |
| Node.js / OpenSSL | v24.22.3 / 3.5.9 |
| npm | 11.19.1 |
| TypeScript | 7.0.2 |
| Node type declarations | 24.10.1 |
| Aiken | v1.1.24+bacbeb3 |
| Aiken stdlib / target | v4.0.0 / Plutus V3 |
| Git / Gitleaks | Apple Git 2.54.0 (Apple Git-157) / 8.30.1 |

| Command or check | Final result |
| --- | --- |
| `git init -b main` | Local empty repository initialized |
| `npm ci --ignore-scripts --no-fund` | Pinned lockfile install succeeded. npm reported 0 vulnerabilities in the installed dependency set |
| `npm test` | TypeScript compiled. Node tests: **29 passed, 0 failed, 0 skipped** |
| `(cd contracts/cardano && aiken fmt --check && aiken check)` | **61 passed, 0 failed**, compiler reported 0 errors and 0 warnings |
| `npm run build`, `node dist/test/generate-fixtures.js`, `(cd contracts/cardano && aiken fmt)` | Explicit regeneration. In a fresh source copy, `cmp` confirmed unchanged JSON fixture, Aiken projection and Aiken lockfile |
| Python 3 `struct` and `hashlib` read-only cross-check | Independently reproduced both metadata/commitment/header vectors, both asset names and the enrollment digest |
| `git ls-files --cached --others --exclude-standard -z` copied to a fresh directory, then `gitleaks dir . --redact=100 --no-banner --report-format json --report-path <local-report>` | **Exit 0, no leaks found**, with default rules and no exclusions other than normal Git ignored files. Both suites also passed after dependency installation in the fresh source copy |

TypeScript generated the fixture signatures. Aiken independently assembled the typed fields and verified those same signatures. Rejection checks include tampered bytes, wrong keys, scalar bounds, point encodings, width errors, network/deployment/document/revision/domain changes and bigint overflow. TypeScript also tests the JSON, timestamp and binary parser boundaries. The first test run found transcription errors in the RFC known-answer data and maximum-size hash expectation. These were corrected against the RFC and an independent Python hash. All rejection expectations were retained.

Native probes recorded a difference for overlong public keys. Node's native import accepted the probed extra byte and verified the signature. Aiken rejected the width at evaluation. The production protocol guards rejected the input before native verification in both runtimes. Node reported an exception for the truncated key probe, while Aiken failed evaluation on all four malformed key/signature widths. The protocol rejection tests passed for every shared negative vector. Initial Gitleaks alerts comprised 17 false positives in the source copy (public fixture values and one prose line). The scan of a built copy counted an additional duplicate generated JS alert. Clearer field names and wording removed these without disabling scanner rules or omitting any case.

Local ignored evidence is in `.toolchains/node-results.log`, `.toolchains/aiken-results.json` and `.toolchains/final-secret-scan.json`. The released-source candidate is identifiable by file digests below. The scan used the source inventory before dependency install and excluded generated build caches, downloaded toolchains and dependency trees. No Git history exists to scan.

| Artifact | SHA-256 |
| --- | --- |
| `packages/protocol/test/fixtures/protocol-v1.json` | `45ea3b052851fa372c6fdbd066b1f7662673d4b73e84ecf4ad873cbe248ca52e` |
| `contracts/cardano/lib/protocol_vectors.ak` | `b3996ea8805ca24e6a3fa603d6b9bbb2e354bf31972696e9d641c94929622649` |
| Revision 1 digest | `eeeaa484da84a97807348504a9e17c563001ee0b609370498e524bf94b6cbd50` |
| Revision 2 digest | `14e94582ea3d0259bfbb7683cb25589e386a98d92e265748b52a25fed5aba3fd` |
| Enrollment digest | `d61f32d8403da22a61a695e5ea6d6cd55c5691e66031a341f89021f679f89d61` |

Added `.gitignore`, `.node-version`, LICENSE, npm package/lock files, `tsconfig.json`, Aiken package/lock files and two Aiken modules, two TypeScript source modules, fixture generator, test suite and JSON fixture. Updated AGENTS, README, ROADMAP, DECISIONS and this status. The frozen vectors use an RFC test key with no deployment authority. Project decisions remain in ADR-011–019.

**Acceptance** — all P1.1 local criteria passed. P1.2 owns full datum/redeemer codecs and deployment-manifest schema. Actual Cardano ledger behavior, script costs and provider history remain later validation gates. The local work date precedes the organizer's published window. Its submission eligibility has not been independently confirmed.

## P1.2 implementation and acceptance

The P1.1 baseline was reverified on Darwin arm64 with `npm test` (29/29), `aiken fmt --check` and `aiken check` (61/61), fixture checksum comparison and a zero-alert Gitleaks scan of an exact staged copy exported with `git checkout-index`. `git diff --cached --check` passed after trimming two pre-existing blank EOF lines in Markdown. The resulting local baseline is `69889880978adb89404a85f27cecb986cfae9d0c`. Staging explicitly selected the 28 source, documentation and lock files. Ignored toolchains, dependencies, build outputs and reports were excluded.

P1.2 preserves all P1.1 hashes and signatures. The codec uses the existing constructor order, field order and counter limits. TypeScript handles canonical CBOR framing. Aiken checks decoded Data and independently serializes through its native builtin. The manifest enforces version, artifact completeness/checksums, Preprod config, compiler blueprint linkage and ordered parameter shapes/values/canonical bytes. ADR-020 specifies the ABI and codec boundary. Network policy application and ledger derivation remain P2/release work.

Exercised tools were Node 24.22.3, npm 11.19.1, TypeScript 7.0.2, Aiken v1.1.24+bacbeb3, stdlib v4.0.0 targeting Plutus V3, Python 3.14.7 and Gitleaks 8.30.1. No dependency or lockfile change was required.

| Command or check | Actual result |
| --- | --- |
| `npm ci --ignore-scripts --no-fund`; `npm test` in fresh source copy | **134 passed, 0 failed, 0 skipped**. Includes all 29 baseline checks |
| `(cd contracts/cardano && aiken fmt --check && aiken check)` | **107 passed, 0 failed**, 0 compiler errors or warnings. Includes all 61 baseline checks |
| `node dist/test/generate-fixtures.js`; `python3 packages/protocol/test/generate-state-vectors.py`; `(cd contracts/cardano && aiken fmt)`; `cmp` | Both JSON fixtures, both Aiken projections and Aiken lock reproduced byte-for-byte |
| `aiken build` and `aiken uplc encode` for ignored local reference fixtures | Verified actual CIP-57 blueprint parameter reference structure and the raw Flat/single CBOR distinction. No project validator scripts built for deployment |
| `gitleaks dir . --redact=100 --no-banner --report-format json` on fresh source copy | 2 default-rule alerts, both verified copies of the same RFC-key synthetic public proof signature. **0 confirmed secrets**. No suppressions |
| Adapted Phase 0 documentation recipe using subset inventory, plus `git diff --check` | Documentation links/anchors, tables/fences and static consistency passed. Whitespace check passed |

Current P1.2 artifacts:

| Artifact | SHA-256 |
| --- | --- |
| `packages/protocol/test/fixtures/state-v1.json` | `0789fa7e6e240239c77325a2cde1c758ff03101a124750e90323bc11cba07e32` |
| `contracts/cardano/lib/state_vectors.ak` | `7649c64b9efdf66cfbf4ec610a5234c1fd1a1bfa4109b1078140dcba31a3c3e0` |

Exact logs are retained locally in ignored `.toolchains/p12-node-results.log`, `.toolchains/p12-aiken-results.json`, and redacted `.toolchains/p12-secret-scan.json`. Changed files: new `contracts/cardano/lib/state_codec.ak` and `state_vectors.ak`; new `packages/protocol/src/manifest.ts`, `plutus-data.ts` and `state-codec.ts`; new `packages/protocol/test/manifest.test.ts`, `state-codec.test.ts`, `generate-state-vectors.py` and `fixtures/state-v1.json`; updated AGENTS, README, BLOCKCHAIN, DECISIONS, TESTING and this status.

**Acceptance:** local P1.2 tests and reproduction pass. The manifest validates applied artifact structure and declared relationships. Full UPLC parameter application, derivation of actual script hashes/policy IDs/addresses via two routes, trusted release digest, provider history coverage, wallet compatibility, and real Preprod observations are pending P2/release. No transaction was conducted and no deployment or source was published.

## P2.1 implementation and acceptance

P1.2 was reverified before commit: 134 TypeScript tests, 107 Aiken checks, all four P1 fixture/projection checksums and staged-copy Gitleaks review. The two alerts were exact public synthetic signatures from P1.2. The resulting local baseline is `b77b5be8ca6e4dd71e5851ad8f9677ab36df8f10`. No generated cache or ignored tool file was staged.

Implemented the four pilot templates and shared on-chain checks in `contracts/cardano/lib/pilot.ak` and `contracts/cardano/validators/`. Registry bootstrap checks seed consumption, own-policy mint and canonical output, both required signers and the detached possession proof. Document mint authenticates the pinned live registry reference and validates the signed initial state. Revision checks one current and continuing state, immutable identity, exact next revision/predecessor, changed commitment, digest, current signer/key and nondecreasing deposit. Unsupported script purposes, registry spends and document revocation reject. The latter lifecycle operations belong to P3. ADR-021 records the pilot choices and P1 protocol files/fixtures are unchanged.

Tools: Darwin arm64 with Node 24.22.3, npm 11.19.1, TypeScript 7.0.2, Aiken v1.1.24+bacbeb3, stdlib v4.0.0, Python 3.14.7 and Gitleaks 8.30.1. No new dependency pins.

| Check | Actual result |
| --- | --- |
| `npm ci --ignore-scripts --no-fund`; `npm test` in fresh source copy | **134 passed, 0 failed, 0 skipped** |
| `(cd contracts/cardano && aiken fmt --check && aiken check -D)` | **201 passed, 0 failed, 0 warnings**, including 94 pilot checks |
| Node P1/pilot generators, Python state-vector oracle, Aiken format and `cmp` | Both frozen P1 JSON fixtures, all three Aiken projections and Aiken lock reproduced byte-for-byte |
| `python3 tools/cardano/pilot_artifacts.py --out <fresh-directory>` | Compiled with `aiken build --deny --trace-level silent`, applied synthetic parameters in ABI order, and reproduced both evidence JSON files in a fresh source copy |
| Aiken blueprint hash/policy/address vs independent Python | Four applied script hashes, two policy IDs and two enterprise testnet addresses agreed. Changing the synthetic document seed changed its policy ID and asset name |
| Source Gitleaks scan, default rules, redacted report | 2 expected alerts from the existing P1.2 public proof fixture. **0 confirmed secrets** |
| Adapted document subset recipe and `git diff --check` | 54 local links, fences, tables, and static consistency passed. Whitespace check passed |

Local Aiken handler measurements are execution estimates for the test contexts. They exclude live network evaluation and complete transaction sizes.

| Case | Applied script bytes | Memory units | CPU steps |
| --- | ---: | ---: | ---: |
| Immutable registry state | 383 | — | — |
| Registry bootstrap | 2930 | 388799 | 189695617 |
| Document issue | 4265 | 702106 | 298337910 |
| Document revision | 4594 | 953869 | 387317853 |
| Revision with added lovelace and unrelated change | 4594 | 1052732 | 418357842 |

- [Applied pilot artifact evidence](evidence/p2.1/pilot-artifacts.json) SHA-256 `16705d53c6aa1c06f2892d8a6d516cc6717f964b15b7d82f5ac82f9023b84413`.
- [Actual unapplied Plutus V3 blueprint](evidence/p2.1/plutus-templates.json) SHA-256 `ba7893d056d40bf5718e4326d261af771669bc0dd1ce7b57709ec79cbc803cda`.
- Pilot Aiken vector SHA-256 `5f939a47ef1bedf86be7a635e4c8a62475cda7fa5b1489b40f518ee52ee77803`. Contract source inventory SHA-256 is `0b5652775b4ef66fa49e45780eb4af3fa1b1a6f5e33081d78ac407ea0e6e1335`. The artifact evidence lists every input file hash and the compiler executable digest.

Actual log files remain ignored under `.toolchains/p21-node-results.log`, `.toolchains/p21-aiken-results.json`, and `.toolchains/p21-secret-scan.json`. The fixtures' synthetic addresses and IDs do not describe deployed contracts. No Preprod or Mainnet transaction was signed or submitted.

**Acceptance:** local P2.1 implementation, regression suites, reproducible artifacts and independent derivation pass. Full serialized transaction size, minimum UTxO/fee assumptions, ledger execution, spendable real testnet seeds, provider history, wallet compatibility, and release receipt/manifest remain unverified. Lifecycle acceptance is deferred to P3.

## P2.2 unsigned Preprod bootstrap evidence

P2.1 baseline reverified with `npm test` (134/134), `aiken fmt --check && aiken check -D` (201/201), recompilation and `cmp` of both evidence files, `git diff --cached --check`, staged file review and Gitleaks of the exact index. The two alerts were the previously identified RFC-key public fixture signatures. The resulting local commit is `3bc28518c08c8dd108058f09317569b997eb687d`.

The unsigned path pins Mesh transaction and core-cst **1.9.1** and Koios Preprod API v1. The upstream dependency graph initially reported four npm advisories, traced to `ip-address`. The compatible local path was retested with a lockfile override at 10.7.6. Both install and audit on the final lockfile reported zero advisories. Tools exercised: Node 24.22.3, npm 11.19.1, TypeScript 7.0.2, Aiken v1.1.24+bacbeb3 and stdlib 4.0.0, Python 3.14.7, Gitleaks 8.30.1. Project source remains strict TypeScript. ADR-022 records the vendor declaration and script-wrapper handling.

**Live read observations:** the [sanitized Preprod probe](evidence/p2.2/preprod-read-probe.json) at 03:25:38 UTC / 08:55:38 Asia/Colombo on 18 November verified genesis magic 1 and tip at block 5,425,421, slot 139,289,094 (epoch 326). Koios returned current ledger parameters, a historical transaction with a reference input, the resolved reference output from block 4,066,836, a separate extended output with an inline datum, and the datum bytes. The 237-byte datum matched an independent Blake2b-256 hash. Evidence-only sample outputs belong to unrelated transactions. An earlier transport failure passed on retry. Blockfrost returned 403 without a project ID. Koios Ogmios `queryNetwork/tip` was reachable. No live bootstrap `evaluateTransaction` call was made because the project lacks approved funding inputs.

The [observed parameter file](evidence/p2.2/preprod-protocol-parameters.json) SHA-256 is `66eb079185333cf62ef1efe26c29efce6f32ef6ef17ae44402f67c42fee1b6a7`. Observed parameters included 4,310 lovelace per output byte, fee 155,381 lovelace plus 44 per byte and execution charges, 150% collateral, max unsigned/fully witnessed transaction limit 16,384 bytes, and transaction execution limits of 17,500,000 memory and 10,000,000,000 CPU steps. Fresh parameters must be queried at the next real attempt.

**Local CBOR evidence only:** [synthetic bootstrap simulation](evidence/p2.2/synthetic-bootstrap-simulation.json). Mesh applied the pinned ABI and matched Aiken/Python script bytes, policy ID, registry address, and asset name for the local fixture. The builder decoded the final CBOR and checked exact seed/collateral, two required signers, zero signing witnesses, pinned V3 script witness, one state NFT, inline initial datum, change, collateral return, minimum ADA and caps. Scalus and independent Aiken evaluated the same compiled mint witness against synthetic UTxOs.

| Measurement | Synthetic local result |
| --- | --- |
| Unsigned CBOR SHA-256 | `72646c730644d5a521dbbbebcadac4c5499ad6a1585531eff950f8a0f4288176` |
| Body hash | `5e5f3efc02f1d6cbd2cfe30a8daf960c8527450f23a40dc52d578609976712c2` |
| Bytes | 3,672 unsigned with a 3,892-byte signed-size allowance |
| Fee and state deposit | 362,812 and 1,935,190 lovelace, respectively |
| Collateral at risk | 544,218 lovelace, with 9,455,782 lovelace return |
| Scalus and Aiken measured units | Both 343,509 memory and 179,088,648 steps |
| Allocated units | 377,860 memory and 196,997,513 steps |

| Command or verification | Result |
| --- | --- |
| `npm ci --ignore-scripts --no-fund`; `npm audit --audit-level=low`; `npm test` in a fresh source copy | **159 passed**, 0 failed or skipped. Final audit reported 0 vulnerabilities |
| Node P1 and pilot generators, Python state-vector oracle, Aiken format and `cmp` | Both P1 JSON fixtures, all three Aiken projections and Aiken lock reproduced byte-for-byte |
| `(cd contracts/cardano && aiken fmt --check && aiken check -D)` | **201 passed**, 0 failed or warnings |
| `aiken tx simulate --zero-time 1655769600000 --zero-slot 86400 --slot-length 1000` with the three generated synthetic CBOR files | Compiled bootstrap mint succeeds. Units exactly match Scalus |
| `node dist/src/cardano/preprod-cli.js probe <tx> <txid#index> <datum-hash>` | Live Preprod tip, parameters, historic reference and UTxO reads plus independent datum hash match |
| `python3 tools/cardano/derive_bootstrap.py` with local fixture seed and identity settings | Aiken/Python matches frozen registry script, bootstrap policy and asset name. Mesh comparison passes in Node |
| Gitleaks default rules with redacted report | 2 known public synthetic fixture alerts, 0 confirmed secrets |

The test/simulation/scan logs and synthetic CBOR are ignored under `.toolchains/p22-*`. New code is in `packages/protocol/src/cardano/`, the independent Aiken check is `tools/cardano/derive_bootstrap.py`, and provider and builder tests are `packages/protocol/test/preprod.test.ts` and `bootstrap.test.ts`. No P1/P2.1 cryptographic source or fixtures changed. Changes to package files, workspace ignores, and documentation are recorded in ADR-022 and the [runbook](docs/BLOCKCHAIN.md#p22-unsigned-bootstrap-runbook).

**Remaining acceptance gate:** the two dedicated addresses have no observed UTxOs. After the owner requests free Preprod tADA to each address, wait for both outputs to meet the three-block depth requirement and check the seed and ADA-only collateral independently. Derive the detached enrollment digest using the funded seed, obtain and verify the issuer document-key proof, then run the live prepare command. Require exact Aiken/Mesh agreement, successful Ogmios evaluation and a fresh reread before writing an owner-review file. No live unsigned CBOR or live CBOR hash exists. No transaction was signed or submitted.

### P2.2 dedicated funding preparation

- Reverified the baseline with `npm audit --audit-level=low` (0 advisories), `npm test` (159 passed), `aiken fmt --check && aiken check -D` (201 passed) and `git diff --cached --check`. Reviewed the 19 staged files and ran Gitleaks 8.30.1 on an export of the exact index. Its two alerts are the known public synthetic fixture signatures. Committed locally as `34fb9a33877cbb83d9122e8f5b8f11591136cd89`.
- Provisioned distinct synthetic governance payment, issuer payment and issuer document Ed25519 roles with CryptoKit and Apple Swift 6.4. Private values were stored as non-synchronizing items in the local macOS login Keychain with its default access controls. The helper exposes only role public metadata, which was independently read back and matched to the provisioned public file. Repeated provisioning refused to overwrite the roles and the public metadata remained unchanged. Private-key retrieval for signing has yet to be exercised. The macOS Keychain-selection API emitted a deprecation warning.
- The local public profile is `~/Library/Application Support/PassageProof/preprod-p22/deployment.public.json` (0600, parent directory 0700; SHA-256 `e2d916eb3e4ac07a1666f0cb79deceb6eabc5896ef72c99fa2dc026d3d69b524`). Mesh and independent Python Blake2b-224 and CIP-19 Bech32 derivation agreed on both enterprise payment addresses. The document key is distinct and has no payment role. Network magic 1 was separately confirmed by the fixed Preprod provider.
- `node dist/src/cardano/preprod-wallet.js discover <public-roles> <public-profile>` ran against the two dedicated addresses on 18 November at 03:42:40 UTC. Koios returned zero UTxOs at tip height 5,425,471, slot 139,290,144, epoch 326. Parameters SHA-256 `66eb079185333cf62ef1efe26c29efce6f32ef6ef17ae44402f67c42fee1b6a7`. No discovery configuration with outrefs was written.
- The follow-up `npm test` passed **163/163** and Aiken formatting and `aiken check -D` passed **201/201**. The four new TypeScript checks cover public identity derivation, malformed or reused keys, funding eligibility and bounded provider discovery. The exact staged-source Gitleaks scan found only the same two public fixture signatures and zero confirmed secrets. The live non-empty discovery route, detached proof and real bootstrap evaluation remain pending funding.

## Handoff and change log

Current stopping point: fund the two dedicated addresses through the official Preprod faucet. Resume with discovery after three blocks of depth, then run enrollment and unsigned prepare. Payment transaction signing and submission require explicit approval.

| Date | Change | Validation/status impact |
| --- | --- | --- |
| 2026-11-16 | Empty workspace inspected; official-source research started | No prior implementation to preserve |
| 2026-11-17 | Phase 0 files completed; protocol/trust/optional-proof boundaries specified and reviewed | Documentation validator passed; architecture approval pending; all implementation remains not started |
| 2026-11-17 | Recorded narrow owner approval, successful registration and official version preflight | Implementation pending 19 November build window |
| 2026-11-17 | P0.1 documents eight security remediations and corresponding tests; ADR-011–018; reduced mandatory roadmap | Documentation checks pass with evidence above; stopped after P0.1; no implementation/phase advancement |
| 2026-11-18 | Owner lifted local calendar gate and P1.1 implemented and verified | 29 Node tests and 61 Aiken checks pass. Clean source reproduction and default secret scan pass. P1.2 awaits approval |
| 2026-11-18 | Committed verified P1.1 baseline and accepted P1.2 local codecs/manifest | 134 TypeScript tests and 107 Aiken checks pass. Frozen vectors reproduced. Scan findings triaged. P2 awaits authorization |
| 2026-11-18 | Committed verified P1.2 and completed local P2.1 pilot | 201 Aiken and 134 TypeScript checks pass. Plutus V3 artifact checks pass. Preprod evaluation and authorization remain pending |
| 2026-11-18 | Committed P2.1 and implemented unsigned P2.2 bootstrap path | Live public reads verified. 159 TypeScript and 201 Aiken checks pass. Scalus and Aiken match on synthetic CBOR. Live artifact blocked on approved inputs |
| 2026-11-18 | Committed P2.2 baseline and provisioned dedicated synthetic Preprod identities | Independent address derivation agrees. 163 TypeScript and 201 Aiken checks pass. Both addresses are awaiting faucet funding |

Future entries must state actual changes, test evidence, unresolved failures and the exact next task. Keep secrets out of this handoff file.
