# PassageProof

Privacy-preserving document provenance and comparison for Sri Lankan migrant workers. Team Lunafy's proposed UniHack 2026 prototype helps a worker check who signed a document, whether its bytes changed, which revision is current, and which employment terms deserve review.

**Current milestone: Phase 7 release preparation, not final acceptance.** Confirmed Cardano Preprod pilot issuance and revision, independent live verification, a local browser and real local-model comparison are working. New issuer lifecycle scripts remain locally tested only; Midnight generated and independently verified genuine local proofs and synchronized an official Preview wallet, but has no accepted public proof transaction. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for current gates.

## What the prototype will demonstrate

1. A synthetic issuer signs a document commitment using a separately managed Ed25519 key.
2. The deployed Cardano Preprod pilot enforces authorized issuance and sequential revisions. New Aiken lifecycle candidates add suspension, rotation and revocation locally; **their on-chain behavior has not been demonstrated or deployed**.
3. A worker checks a document without owning a wallet. Phase 2's independent live verifier authenticates the confirmed chain. The new portable bundle's self-computed SHA-256 checksum provides accidental-tamper detection only; an unanchored bundle yields `UNKNOWN`, not trusted blockchain verification.
4. A local comparison report points to exact source passages for changed salary, fees and employer. AI explanations remain advisory; broad clause analysis is deferred.
5. Optional Midnight research has produced a genuine local proof for a private agreed-fee bound with separate-process verification; public-network deployment is not yet accepted.

**Cryptographic verification does not establish legal authenticity.** A valid signature identifies a key; onboarding evidence determines how that key is associated with an organization. Neither a blockchain record nor an AI report officially verifies a job, employer, visa, or recruitment agency. Documents, names, passport numbers, salaries, private hashes, and commitment openings must stay off public chains.

The mandatory demo uses local tools, protected private files and a small browser viewer. Hosted accounts, saved multiuser cases, sharing grants and durable analysis queues are deferred. Midnight requires early core completion and additional capacity; it is not on the mandatory delivery path.

## Documentation map

| Document | Purpose |
| --- | --- |
| [Project status](PROJECT_STATUS.md) | Current phase, evidence, blockers, next task, handoff |
| [Agent instructions](AGENTS.md) | Rules for safely resuming work |
| [Product](docs/PRODUCT.md) | Users, scope, adoption assumptions, demo |
| [Architecture](docs/ARCHITECTURE.md) | Components, flows, boundaries, repository layout |
| [Blockchain](docs/BLOCKCHAIN.md) | Signed bytes, trust roots, Cardano invariants, optional Midnight |
| [Security](docs/SECURITY.md) | Threats, authorization, key management, privacy |
| [AI system](docs/AI_SYSTEM.md) | Extraction, comparison, evidence, evaluation |
| [Database](docs/DATABASE.md) | Proposed schema, retention, consistency |
| [API](docs/API.md) | Proposed application endpoints and error semantics |
| [Roadmap](docs/ROADMAP.md) | Small phases, owners, gates, dates, scope cuts |
| [Testing](docs/TESTING.md) | Verification requirements and evidence format |
| [Decisions](docs/DECISIONS.md) | ADRs, official sources, unresolved choices, changes |

## Development and submission

Use Node 24.22.3 with npm 11.19.1 and Aiken 1.1.24. From the project root run:

```sh
npm ci --ignore-scripts --no-fund
npm test
(cd contracts/cardano && aiken fmt --check && aiken check)
```

The Aiken lockfile pins stdlib v4.0.0. Tests read the frozen synthetic JSON fixture and its formatted Aiken projection. To regenerate both deliberately, run `npm run build`, then `node dist/test/generate-fixtures.js`, then `(cd contracts/cardano && aiken fmt)`. Review the fixture diff before accepting any change. The RFC test key and openings in these fixtures are public and have no deployment authority.

P1.2 golden state vectors are in `packages/protocol/test/fixtures/state-v1.json`. To reproduce them independently in a fresh source copy, run `python3 packages/protocol/test/generate-state-vectors.py` followed by `(cd contracts/cardano && aiken fmt)`. Compare the JSON and Aiken projection to the frozen originals. The deployment manifest tests use synthetic artifacts.

For a clean local build of the Plutus V3 pilot artifacts and independent hash/address checks, run `python3 tools/cardano/pilot_artifacts.py --out <fresh-directory>` with pinned Aiken on PATH. Compare the output to `evidence/p2.1/`. These artifacts use synthetic parameters and have no deployment receipts. Lifecycle actions reject in this pilot.

The P2.2 [unsigned bootstrap runbook](docs/BLOCKCHAIN.md#p22-unsigned-bootstrap-runbook) describes the live Preprod inputs and local simulation commands. The live path accepts only explicitly approved seed and collateral references.

## Reproducing the Phase 2 vertical slice (Issue → Verify → Revise → Verify)

With the pinned toolchain and local demo vault in place (read-only against Cardano Preprod):

```sh
npm run build
# 1. Verify original issuance (Revision 1 — now superseded by Revision 2)
node dist/src/cardano/verify-first-issue-cli.js --revision 1
# 2. Verify current revision (Revision 2 — current on Preprod at 95c9beca...#0)
node dist/src/cardano/verify-first-issue-cli.js --revision 2
# 3. Replay bootstrap and issuance in pinned Aiken
node tools/cardano/verify_first_issue_aiken.mjs .toolchains/aiken-aarch64-apple-darwin/aiken
# 4. Run full Node (with Aiken replay) and Aiken test suites
PASSAGEPROOF_REPLAY_AIKEN="$PWD/.toolchains/aiken-aarch64-apple-darwin/aiken" npm test
(cd contracts/cardano && ../../.toolchains/aiken-aarch64-apple-darwin/aiken fmt --check && ../../.toolchains/aiken-aarch64-apple-darwin/aiken check -D)
```

## Phase 3 local lifecycle and confidentiality demo

The following commands use **synthetic, in-memory fixtures** and make **no blockchain signing, deployment, or submission calls**:

```sh
npm run build
node dist/src/cardano/phase3-cli.js all
node dist/src/cardano/phase3-cli.js revoke
npm test
(cd contracts/cardano && ../../.toolchains/aiken-aarch64-apple-darwin/aiken fmt --check && ../../.toolchains/aiken-aarch64-apple-darwin/aiken check -D)
```

The simulated scenarios cover valid/superseded documents, suspension, rotation, compromise, revocation, bundle tampering, missing evidence and multi-case local confidentiality. The CLI explicitly labels results `SIMULATED_LOCAL`, **not on-chain confirmation**. Local AES-256-GCM storage uses an owner-only file key provider only for synthetic CLI/tests; A temporary synthetic Keychain integration was tested; production key provisioning and live lifecycle transactions remain incomplete.

**Portable bundles are not independent chain receipts.** A self-contained checksum can be recomputed by anyone; `verifyPortableBundle` returns `UNKNOWN` for locally consistent evidence until it is independently checked against a pinned, authenticated Cardano trust root and current on-chain history. Use the Phase 2 live verifier for actual Preprod issuance/revision claims.

The target is a public GitHub repository under Apache-2.0, basic documentation, and a 2–4 minute demo submitted by **14 December 2026, 12:00 noon Asia/Colombo** per the organizer email. Apache-2.0 LICENSE exists. Official repository invitation acceptance, authorized publication, approved video and project submission remain pending. All implementation and demonstration must use test networks and synthetic data. [Official UniHack page](https://www.coinceylon.com/unihack2026/)


### Phase 3 candidate artifact reproduction

Run `python3 tools/cardano/lifecycle_artifacts.py --aiken .toolchains/aiken-aarch64-apple-darwin/aiken --out .toolchains/p3-acceptance/reproduce` from the repository root (use an absolute Aiken path if needed). Compare the two JSON artifacts with the synthetic fixtures in `evidence/p3.1/`. The pinned Node test suite exercises actual compiled lifecycle scripts using synthetic transaction contexts and Scalus. It does not submit transactions or establish live deployment trust. New role provisioning is operator-controlled and separate from P2; no payment signatures or broadcast are permitted by this command.


## Local viewer and release rehearsal

From the pinned root environment:

```sh
npm run build
npm run viewer:build
npm run viewer:serve
```

Open http://127.0.0.1:4317. See [browser reproduction](evidence/p5/README.md), [release rehearsal](evidence/p7/README.md) and [optional Midnight research](contracts/midnight/README.md). The browser verifies a fixed public pilot and local synthetic documents; it is not an official identity verifier or a hosted production service. Stop the local server before automated browser tests. The browser test uses actual Preprod read-only data, requires compatible installed Chromium, and fails closed when the provider is unavailable.
