# Verification and acceptance plan

No application tests have run in Phase 0 because there is no implementation. Documentation checks are a separate evidence class. Record actual commands/results in [PROJECT_STATUS.md](../PROJECT_STATUS.md); acceptance targets here are not pass claims.

## Phase 0 documentation check

Run from the repository root with the host's Python 3 standard library; this installs nothing and checks only documentation. It verifies the exact requested file set, nonempty files, code fences, local Markdown links/anchors (including explicit legacy HTML anchors), and table column counts. Manual review additionally covers trust boundaries, invariant consistency, immutable deployment changes, API/data alignment, phase gates and truthful status claims. Neither check proves the cryptographic implementation. This remains applicable to P0.1.

```sh
python3 - <<'PY'
from pathlib import Path
import re
root = Path.cwd()
names = ['README.md', 'AGENTS.md', 'PROJECT_STATUS.md']
names += ['docs/' + n + '.md' for n in (
    'PRODUCT ARCHITECTURE SECURITY BLOCKCHAIN AI_SYSTEM DATABASE API '
    'ROADMAP TESTING DECISIONS').split()]
actual = {p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}
assert actual == set(names), f'Unexpected/missing files: {actual ^ set(names)}'
links = 0
for name in names:
    path = root / name
    data = path.read_text()
    assert data.strip(), f'Empty: {name}'
    assert len(re.findall(r'^```', data, re.M)) % 2 == 0, f'Fences: {name}'
    for target in re.findall(r'(?<!!)\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)', data):
        if re.match(r'^(https?://|mailto:)', target):
            continue
        links += 1
        part, _, anchor = target.partition('#')
        dest = (path.parent / part).resolve() if part else path
        assert dest.is_file(), f'Missing link: {name}: {target}'
        if anchor:
            heads = re.findall(r'^#{1,6}\s+(.+?)\s*#*$', dest.read_text(), re.M)
            slugs = [re.sub(r'[^\w\- ]', '', h.lower()).replace(' ', '-') for h in heads]
            slugs += re.findall(r'<a id="([^"]+)"', dest.read_text())
            assert anchor in slugs, f'Missing anchor: {name}: {target}'
    in_fence = False
    columns = None
    for line in data.splitlines():
        if line.startswith('```'):
            in_fence = not in_fence
        if not in_fence and line.startswith('|'):
            count = len(re.findall(r'(?<!\\)\|', line))
            if columns is not None:
                assert count == columns, f'Table columns: {name}: {line}'
            columns = count
        else:
            columns = None
print(f'PASS: {len(names)} requested files; {links} local links; fences/tables valid')

# P0.1 static consistency assertions; these are not application/crypto tests.
docs = {name: (root / name).read_text() for name in names}
required_findings = {f'F{i}' for i in range(1, 9)}
for name in ('PROJECT_STATUS.md', 'docs/TESTING.md'):
    found = set(re.findall(r'^\| (F[1-8]) ', docs[name], re.M))
    assert found == required_findings, f'Finding coverage: {name}: {found}'
adr_ids = re.findall(r'^### ADR-(\d{3}) ', docs['docs/DECISIONS.md'], re.M)
assert len(adr_ids) == len(set(adr_ids)), 'Duplicate ADR IDs'
assert {f'{i:03}' for i in range(11, 19)} <= set(adr_ids), 'Missing remediation ADR'
rows = re.findall(r'^\| (P[1-7]|Reserve) \| [^|]+ \| (\d+) \| (\d+) \| (\d+) \|', docs['docs/ROADMAP.md'], re.M)
assert {r[0] for r in rows} == {'P1','P2','P3','P4','P5','P7','Reserve'}
assert all(int(a) + int(b) == int(total) for _, a, b, total in rows)
core = sum(int(total) for phase, _, _, total in rows if phase != 'Reserve')
reserve = next(int(total) for phase, _, _, total in rows if phase == 'Reserve')
assert (core, reserve) == (136, 24), 'Roadmap budget mismatch'
widths = {
    'revision': (len('PassageProof:revision:v1\0'.encode()) + sum([2,4,32,28,32,28,32,1,8,32,32,8]), 264),
    'enrollment': (len('PassageProof:enroll:v1\0'.encode()) + sum([4,32,28,32,8,28,32]), 187),
    'commitment': (len('PassageProof:commit:v1\0'.encode()) + 32*3, 119),
    'document name': (len('PassageProof:doc-id:v1\0'.encode()) + 32 + 4, 59),
    'registry name': (len('PassageProof:registry-id:v1\0'.encode()) + 32 + 4, 64),
}
assert all(actual == expected for actual, expected in widths.values()), widths
for obsolete in ('registry may be suspended/revoked', 'All mutations except session exchange',
                 'UQ `(document_policy,document_name)` when set', 'Cache by the two input digests'):
    assert not any(obsolete in data for name, data in docs.items() if name != 'docs/TESTING.md'), obsolete
print(f'PASS: 8 finding mappings; 8 remediation ADRs; {core}+{reserve}=160 hours; 5 protocol width totals; obsolete rules absent')
PY
```

This strict inventory check is for P0 only; later phases intentionally add implementation files and must update the applicable documentation check rather than deleting legitimate new files.

## Evidence classes and definition of done

Use `documented`, `implemented_unverified`, `tested_local`, `tested_testnet`, `accepted`, and `deferred` precisely. Tests with simulated providers prove local handling only. A testnet feature requires genuine network evidence. A compiled Compact circuit is not an executed proof.

Each completed task needs: specification/ADR reference; source revision or file digest; exact command; pinned runtime/tool versions; timestamp/timezone; environment/network; exit status and pass/fail counts; sanitized log/artifact path; reviewer; known gaps. If no Git commit exists, use artifact hashes and explicitly say uncommitted. Never invent a commit or transaction ID. Optional scope can be deferred without claiming it passed.

Future evidence layout:

```text
evidence/<phase>/<run-id>/summary.md
evidence/<phase>/<run-id>/versions.json
evidence/<phase>/<run-id>/results.json
evidence/<phase>/<run-id>/transactions.json   # actual public receipts only
```

Do not include private fixtures, secrets, wallet seeds, commitment openings, raw model requests, or personal data in public evidence. Synthetic private test material may be published only if intentionally generated and reviewed as public fixtures; never publish runtime keys with funds or governance authority. For core demonstration, keep document openings in private bundles and show that they are absent from the chain.

## Test layers

| Layer | What to prove | Gate |
| --- | --- | --- |
| Documentation | Requested files, links, status honesty, cross-file consistency | P0 |
| Pure protocol tests | Exact bytes/hashes/signatures, canonical JSON, bounds | P1 |
| Aiken unit/property tests | Every authorized/forbidden state transition and token invariant | P2/P3 |
| Codec/builder integration | TypeScript ↔ Aiken agreement and correct transaction construction | P2/P3 |
| Provider adapter tests | Real documented reads/evaluation/submission plus controlled failures | P2/P3 |
| Real Cardano smoke | Bootstrap/issue/revise/rotate/revoke actually accepted and reread | P2/P3/P7 |
| Local storage/journal tests | Owner-only access, encryption, exports, cleanup, restart, reconciliation | P2/P3 |
| Deferred API/storage tests | Login CSRF, case isolation, caches, jobs, retention and restore | Before deferred service activation |
| Analysis evaluation | Evidence grounding, scoped accuracy, injection, real model behavior | P4 |
| Browser E2E | Worker without wallet, public-only wallet bridge if needed, local private file selection | Bridge P2 if needed; viewer P5/P7 |
| Optional Compact tests | Circuit constraints, real prover, real accepted proof, privacy inspection | P6 only |

Aiken has a [built-in unit/property test framework](https://aiken-lang.org/language-tour/tests). Actual commands such as `aiken check` must be exercised with the selected tool version before their output is recorded. Choose the TypeScript/browser test runners in P1; do not list nonexistent npm scripts as ready to run.

## Protocol vectors

- Standard Ed25519 known-answer vector and a project-specific signature over a 32-byte header digest; wrong key, changed message, truncated/overlong key/signature, and unsupported algorithm fail.
- Same file and opening reproduce the same commitment; different opening changes it; different file/metadata fails. Test empty/one-byte/maximum-size files. Never normalize bytes before hashing.
- JCS field order, escaping, Unicode, null value, duplicate-key rejection, unknown fields and noncanonical numeric transport. Reject extra JSON fields instead of leaving unsigned semantics.
- Big-endian widths, leading zero bytes, asset/policy lengths, uint boundary/overflow, >2^53 counters, zero predecessor for first revision, issue/revise domain/action distinction, network/deployment separation.
- Node/local verifier/Aiken agree byte-for-byte on both happy and failing vectors. Browser results agree on supported runtimes or fail with an explicit unsupported environment.

### P1.1 required vector inventory

TypeScript signs; Aiken reconstructs each digest independently from typed fields and verifies the same published signature. Do not feed a TypeScript-preassembled header into Aiken as the only interoperability test. Aiken does not parse metadata JSON or implement signing. Test commitment construction there from synthetic opening/file-digest/metadata-digest inputs only; private inputs never enter a real transaction. Pin independently reviewed expected outputs in fixtures; do not regenerate expected values from the code under test during the test run.

Each positive fixture exposes original synthetic bytes/length, canonical metadata UTF-8 and hex, file/metadata digests, opening, commitment preimage/digest, each encoded header field, full header/digest, key and signature. Include revision 1, revision 2/predecessor, enrollment, document-name and registry-name preimages/digests. Assert lengths: revision header 264; enrollment preimage 187; commitment preimage 119; document-name preimage 59; registry-name preimage 64 bytes. Changing the final domain NUL to two printable characters must fail agreement.

Mandatory encoding cases: decimal `0`, `1`, `2^53-1`, `2^53`, `2^53+1`, `2^63-1`; reject overflow/increment-at-limit, negative, `-0`, `+1`, `01`, fraction/exponent, spaces, non-ASCII digits, excessive length and every JSON Number counter. Test zero-invalid revision, u32 limits, endianness and leading zero **bytes**. Test strict UTF-8/BOM, overlong/invalid byte sequences, lone surrogate escapes, valid non-BMP characters, duplicate keys including escaped names, unknown/missing fields, wrong types, noncanonical hex, reordered/pretty JSON yielding identical JCS, trailing second JSON value, trailing binary bytes and exact timestamp/calendar rules. File-byte length mismatch fails even with an otherwise internally consistent signed metadata object. Unknown schema/action/algorithm/message scheme and issue/revise/predecessor mismatch fail.

Mandatory Ed25519 corpus: valid RFC 8032 known answers and project/enrollment vectors; `S = L`, `S > L`, noncanonical R/public-key encodings, invalid/off-curve points, identity/small-order R and public keys, correct-length invalid keys, zero/truncated/overlong inputs, changed digest/key, and public-key import round trips. Attribute published adversarial fixtures and expected results; include raw runtime true/false/exception plus normalized outcome. Test adapter exceptions explicitly, but keep injected exception tests distinct from real-runtime negative fixtures. Forbidden input must never become valid; valid fixtures must not throw. Missing crypto reports unavailable. Any unresolved Node/Aiken acceptance mismatch blocks P1.1 completion and protocol freeze; never waive a failing vector or substitute custom curve math.

## Aiken adversarial matrix

| Area | Required negative cases |
| --- | --- |
| Registry bootstrap | Seed not consumed, remint, extra token name/quantity, burn, wrong output address, malformed initial status/epoch, wrong self-policy, missing governance/issuer signature, invalid new-key proof |
| Registry lifecycle | Unprivileged actions, missing new wallet/possession proof, either current key retained, skipped epoch/revision, field mutation, marker decreasing/future epoch, resume unsafe key, mutation after terminal revoke |
| Registry authenticity | Lookalike datum/address with fake policy, token in wrong address, duplicate registry references, missing reference, stale spent registry, registry spent instead of referenced |
| Document mint | Seed reuse, wrong initial revision/predecessor/key, no issuer wallet signature, wrong detached signature, header-field substitution, incorrect deployment/registry/document identity, wrong output/token quantity |
| Revision | Missing/wrong signer, old key after rotation, suspended/revoked issuer, unsafe epoch, old state input, skipped/repeated version, wrong predecessor, equal commitment, forged header digest, cross-document/cross-deployment replay |
| Value preservation | Token diverted to wallet, wrong continuing address, two continuing outputs, two state inputs/multiple satisfaction, token burn/remint, extra assets in state, ADA deposit reduced |
| Revocation | Issuer-only withdrawal with Suspended/Revoked registry or unsafe epoch; wrong/old/missing signer; fake/stale registry; changing content/revision; reviving/burning tombstone; treating governance withdrawal as issuer signature |
| Input robustness | Missing inline datum, wrong constructors/lengths, negative/out-of-range integers, unknown redeemer/script purpose, malformed nested data |

Property tests generate valid baselines and mutate one constrained field; acceptance is invariant preservation, not merely high line coverage. Measure worst-case supported script size/execution cost/transaction size against queried network parameters. If it does not fit, reduce datum/flow complexity via ADR and re-run the full relevant vectors; never skip a signature or token check to fit a budget.

### Revocation and recovery acceptance

Positive cases: current issuer wallet alone withdraws an Active document under Active/safe registry; governance alone withdraws under Active, Suspended and Revoked registries, including a compromised epoch. Use separate documents for terminal branches. An unrelated document signing key alone cannot withdraw. Check unchanged commitment/header/revision/epoch/identity, same address/token/deposit, one successor and zero mint/burn in every success.

Adversarial cases: confirmed suspension or compromise stops issuer withdrawal, including a wallet stolen before suspension; revoked registry never authorizes issuer withdrawal; wrong/old/missing signer and stale/fake references fail. Even governance cannot change signed fields or revive a revoked document. Simulate the ordering race: an issuer withdrawal ordered before suspension can succeed and must not be mislabeled as prevented. Real P3 receipts must demonstrate issuer and governance branches (including governance withdrawal from a restricted registry), in addition to unit/property tests.

Fresh-key tests are two layers. Contract tests reject unchanged document key, unchanged wallet key, both unchanged, invalid new-key proof, missing new-wallet signature and epoch overflow; a fresh pair increments epoch and preserves the marker. Governance-tool/verifier tests build authenticated history with at least three epochs, compromise an older pair, then attempt document-key-only, wallet-key-only and both-key reuse under higher epochs. Tool refuses all earlier-epoch reuse; verifier marks compromised-key reuse compromised even if a manually governance-signed transaction could bypass the tool. Missing/stale/discontinuous/cyclic history or needing a 257th transition blocks signing and yields unknown verification, never safe; a complete 256-transition history is within the bound. Repeated status states within one epoch are not reuse. Test safe resume after fresh recovery, normal rotation preserving history, and replacement bootstrap checking retired-root history. These tests must not claim the entire historical blacklist is enforced on-chain.

### Reproducible deployment acceptance

P1.2 schema tests reject missing unapplied/applied script bytes, language version, blueprint, source revision/tree digest, locks/tool checksum, build flags or ordered parameter encodings. P2/release tests build from pinned source in a clean environment, compare bytes/checksums, apply parameters independently in declared order, and derive policy IDs/script hashes/addresses/asset names through two documented routes. Compare to actual chain artifacts. Mutate seed, parameter order, language tag, CBOR wrapping and script bytes; mismatches must fail. The verifier must work from released artifacts, a separately trusted manifest, a private bundle/document and chain access with our DB/API absent.

### P1.2 local reproduction

Run the pinned TypeScript and Aiken suites. The Python standard-library oracle in `packages/protocol/test/generate-state-vectors.py` independently reconstructs the golden CBOR and Aiken projection. Run it in a fresh source copy, format with pinned Aiken, and compare both files byte-for-byte before accepting new vectors. The TypeScript suite exercises wire-level canonical CBOR including malformed lengths and trailing input. Aiken independently verifies native serialization and rejects malformed decoded Data. Its tests do not claim to inspect original ledger CBOR. The manifest suite exercises schema completeness, the linked compiler blueprint, ordered ABI, canonical parameter encodings, artifact bytes/digests, script wrapping and version/network errors. All manifest fixtures are synthetic. Actual policy/address derivation and release build reproduction remain P2/release checks.

### P2.1 pilot checks

Run `npm test` and `(cd contracts/cardano && aiken fmt --check && aiken check -D)`. Pilot tests call the actual Aiken handlers with synthetic transaction contexts. They cover valid bootstrap/issue/revise and rejection of unsupported purposes and lifecycle actions. They also cover registry provenance, signers, seed consumption, mint quantities, asset and address continuity, predecessor/digest/signature binding, datum bounds and deposit preservation. The ledger itself prevents reuse of consumed seeds or stale spent references across transactions. Synthetic contexts cover their local authorization checks.

Reproduce the TypeScript-generated pilot signatures with `npm run build`, then `node dist/test/generate-pilot-vectors.js` and `(cd contracts/cardano && aiken fmt)`. Build and independently check artifacts with `python3 tools/cardano/pilot_artifacts.py --out <fresh-directory>`. Compare both JSON artifacts and all regenerated vectors against the frozen files. Handler execution units are local estimates from the test runner. P2.2 still needs complete unsigned-CBOR size, minimum UTxO, fees, reference input resolution and node evaluation with current Preprod parameters.

### P2.2 unsigned bootstrap checks

The Node tests compare Mesh application to frozen Aiken artifacts, execute the compiled mint script with Scalus, decode and check the unsigned CBOR, and assert the deterministic CBOR/body hashes. Negative tests cover spent/unconfirmed funding, same-input collateral, wrong network and signer, token/datum contamination, proof and seed substitution, insufficient ADA, and size/execution limits. Provider tests check the fixed origin, network magic, freshness, extended output/position and malformed protocol data using fixtures. Live read evidence and the synthetic unsigned result remain separately labeled.

To independently run the same synthetic CBOR through Aiken:

```sh
npm run build
PASSAGEPROOF_SYNTHETIC_EXPORT_DIR=.toolchains/p22-synthetic node --test dist/test/bootstrap.test.js
aiken tx simulate --zero-time 1655769600000 --zero-slot 86400 --slot-length 1000 \
  .toolchains/p22-synthetic/synthetic-unsigned.hex \
  .toolchains/p22-synthetic/synthetic-inputs.hex \
  .toolchains/p22-synthetic/synthetic-outputs.hex
```

The synthetic references have no funded Preprod outputs. Local simulation cannot satisfy the live unsigned bootstrap acceptance gate. Live acceptance additionally requires independently checked approved inputs, a fresh node evaluation of the exact candidate, and a separate owner approval for any later signing or submission.

### P2 first-issuance verifier checks

The first-issuance tests replay the public Koios bootstrap and issuance envelopes and their singleton outputs through a mocked read-only transport. The captured fixture contains public chain evidence only. Use the original vault inputs in the live [first-issuance verification demo](BLOCKCHAIN.md#first-issuance-verification-demo) for a full `VALID`, and run the same command with a modified local copy for `INVALID`. A stale, incomplete, ambiguous or conflicting chain view must yield `UNKNOWN`. Run the separate Aiken replay on actual historical inputs to check enrollment and issuer-signature verification within the respective mint validators. Offline regression establishes verifier behavior under the supplied observations.

### P2 revision-2 preparation checks

Run the Node suite with `PASSAGEPROOF_REPLAY_AIKEN` set to the pinned Aiken executable to replay the synthetic spend in Scalus and Aiken. The revision tests reuse the checked-in public signatures and cover preserved deposit and NFT, spend-pointer ordering for inputs from the same transaction, wrong signature/key/registry/NFT, skipped or repeated revision, wrong predecessor, unchanged commitment, unauthorized signer, spent state, malformed datum and invalid validity interval. Check that the bounded 7,200-slot owner-review interval serializes exactly, 7,201 slots fails, and the revision-only 320-byte fee reserve covers both complete two-payment-witness encodings with measurable margin. Recheck that mint/issue behavior is unchanged. The synthetic CBOR establishes local behavior. [Revision-2 preparation](BLOCKCHAIN.md#revision-2-preparation-and-review) describes the live post-proof evaluation and confirmation checks.

For the signed review gate, verify complete actual signed CBOR size, both payment signatures, unchanged body and Plutus witnesses, and the ledger minimum fee plus a conservative full-envelope upper bound. Inspect each outbound hosted evaluation request: before separate broadcast approval it must carry only the unsigned equivalent. A local signed-CBOR audit may use Aiken, independent CBOR decoding and cryptographic libraries without sending the signed bytes to a hosted provider. The 27 November signed revision-2 Koios evaluation is recorded as an exception and exposure in PROJECT_STATUS.md; do not report it as a broadcast or conceal the egress.

## Real Cardano vertical-slice recipe

1. Pin toolchain/source artifacts, testnet provider/network and wallet; fund with faucet tADA and confirm matching network state.
2. Bootstrap the canonical synthetic issuer. Save actual token, policy/script IDs, registry datum, transaction and block observations.
3. Issue a synthetic PDF commitment with real detached signature and required wallet signature.
4. Verify from a fresh CLI process using trusted manifest + local private bundle + independent provider reads, with PassageProof DB unavailable.
5. Change one byte of the PDF and show mismatch. Evaluate an unauthorized state transition and show rejection; do not deliberately risk collateral on needless invalid submissions.
6. Submit a valid second revision, confirm it, verify predecessor continuity and the old version's superseded status.
7. In P3, repeat under a fresh deployment if scripts changed; rotate keys, show old-key rejection and historical validity, exercise issuer/governance revocation branches and safe recovery, then resolve each signature at its original issue/revise transaction rather than its revocation transaction.
8. Inspect complete transaction CBOR/datums/redeemers/metadata and server logs for forbidden private values; checking only an explorer summary is insufficient.

Record transaction IDs only after actual submission and acceptance observations. Explorer links must be opened/checked, not guessed from an assumed URL pattern. A transaction ID does not alone establish confirmation or script behavior; retain decoded data and reference inputs.

## Persistence, network, and access failures

Test wallet rejection, wrong network, insufficient tADA/collateral, evaluation failure, expired validity window, state race, provider quota, submission timeout before/after acceptance, duplicate submit, restart mid-job, lost lease, stale tip, and changed canonical block. Status must remain pending/unknown or be demoted on rollback; no optimistic “confirmed” timer.

Run two-user/role tests across every private route and job: direct object ID substitution, grant expiry/revocation, issuer isolation, admin private-file denial, report and bundle export, logout/session expiry, CSRF, and deletion while a job is running. Test AES-GCM corruption/wrong associated data fails closed, master key absent, disk full, path traversal, backup restore, purge deadlines and orphan cleanup. Do not log sensitive inputs on negative paths.

The preceding private-route/job/backup suite is a **deferred service activation gate**, not mandatory P3 scope. Core still tests local owner-only permissions, ciphertext/AAD corruption, missing key, path/symlink escapes, expiry denial/startup purge, crash-temp cleanup, explicit plaintext export, no private browser persistence, and no private bytes in public journals/logs. Private saved artifacts from two runs remain independently encrypted and deletable; no global content deduplication.

### Deferred case and login attack tests

- Import identical document/asset/bundle into owner A's case, owner B's case and a second case of A. All imports succeed with separate private versions/artifacts/IDs. Public identity may be shared; access is not. Cross-case file, version, report, job, review, export and cache ID substitution fails without revealing existence.
- Warm A's cache, then request the same input pair in B. Never return A's report/IDs/reviews. Revoke a grant, expire/delete A while a job is running, and restore an old backup: no access or resurrection. B's independently authorized report/document remains available; public history remains intact. Deletion purges A's cache too.
- Submit an attacker's valid login token from a cross-origin form/fetch, with missing/null/foreign Origin, absent/wrong/pre-session-mismatched CSRF, text/plain/form/multipart body, alternate charset, hostile preflight or spoofed forwarded Host. All fail; no session cookie is issued. Reject oversized/duplicate-field/trailing JSON input.
- Same-origin JSON with matching pre-session/CSRF and valid one-use token succeeds exactly once, including concurrent attempts. Assert fresh session ID and CSRF token, destroyed pre-session/prior session, no fixation, no reuse after logout/privilege rotation, and no credentialed cross-origin CORS. Subsequent writes require the new session-bound CSRF token. Browser tests must demonstrate no victim upload can be attached to an attacker account through login CSRF.

## P0.1 finding-to-test traceability

IDs follow the user's eight remediation requirements. All runtime tests below are **required, not executed** in P0.1.

| ID | Specification owner | Required evidence before acceptance |
| --- | --- | --- |
| F1 High | BLOCKCHAIN revocation branches; SECURITY authority | Revocation positive/adversarial matrix and real P3 branch receipts |
| F2 High | ROADMAP scope/budget; ARCHITECTURE/PRODUCT | Capacity review; phase effort re-estimation; no deferred routes/dependencies in core; reproducible mandatory demo |
| F3 Medium | BLOCKCHAIN Ed25519 profile | P1.1 valid/adversarial same-signature corpus and raw runtime outcome comparison |
| F4 Medium | BLOCKCHAIN canonical profile | P1.1 intermediate-byte vectors, strict parser/bounds/trailing-input tests |
| F5 Medium | BLOCKCHAIN fresh-key recovery; SECURITY incident response | Contract immediate-key inequality plus independent historical-reuse/fail-closed tests |
| F6 Medium | DATABASE public/private associations; AI_SYSTEM cache | Independent same-asset imports, cross-case denial and isolated deletion before service activation; local run isolation in core |
| F7 Medium | API session contract; SECURITY CSRF | Same-origin positive and cross-origin/fixation/concurrency attacks before service activation |
| F8 Low | BLOCKCHAIN release artifacts | P1.2 manifest tests; P2/release clean builds and independent policy derivation |

Documentation closure requires all eight rows to have normative rules and explicit tests, preserved links, coherent scope and truthful status. It is not runtime remediation evidence. P1.1 completion additionally requires actual implementation tests and a secret scan; P0.1 must not claim those ran.

## AI, browser, and user understanding

Use the frozen dataset and held-out targets in [AI_SYSTEM.md](AI_SYSTEM.md). Validate quote offsets independently of model output, including Unicode and normalized-source mapping. A real provider evaluation is separate from deterministic stubbed error-path tests. Keep extraction coverage, precision/recall denominators, latency and model costs visible.

Browser checks: narrow viewport, keyboard focus, readable before/after excerpts, labels not dependent on color, no misleading single “verified” indicator, no sensitive URL/caching behavior, and explicit pending/unknown states. Worker verification must work without a wallet extension. The issuer path uses a named tested wallet/browser/version. Usability observations test whether participants confuse a signature with official licensing; record confusion as a defect in wording, not user error.

## Midnight acceptance if attempted

Compile with pinned network-compatible tools, run a genuine local proof server, and submit to the selected public test network. Test accepted within-cap proof; wrong amount/opening; fee above cap; invalid/overflow currency/amount; unauthorized register/revoke; record reuse/mutation; expired off-chain verifier challenge; replayed challenge; revoked record; wrong contract/network; stale Cardano link and independent revocation checks.

Inspect public state/transaction/prover logs for fee/opening/issuer-secret disclosure; use deliberately distinctive synthetic witness values. Test witness-store restart and proof timeout. A JavaScript execution test or hash-shaped string is not evidence of proof generation/verification. Record contract address, compiler/prover/runtime versions, public input/result, accepted transaction ID, actual proving latency and an independently reread result.

## Release blockers

No real Cardano end-to-end evidence; broken signature/lineage checks; data leaked on-chain; unauthorized object access; false official verification or fraud verdict; failing critical lifecycle tests; private keys in repo; nonreproducible verifier; misleading optional proof claim; missing required public repository/LICENSE/demo. No release claim while any of these remain unresolved. An honest smaller feature set is preferable to reporting unfinished features as complete.

## Phase 3 local acceptance observations (30 November 2026)

Environment exercised: macOS arm64; Node **22.22.2**, npm **10.9.7** (not the pinned 24.22.3/11.19.1 release environment), TypeScript 7.0.2; repository Aiken binary `./.toolchains/aiken-aarch64-apple-darwin/aiken` (previously pinned v1.1.24), Gitleaks 8.30.1. A pinned Node/npm rerun remains required before release and final Phase 3 acceptance.

- `npm test`: **227 passed, 0 failed, 0 skipped** (includes Phase 2 regression plus Phase 3 local tests).
- `(cd contracts/cardano && ../../.toolchains/aiken-aarch64-apple-darwin/aiken fmt --check && ../../.toolchains/aiken-aarch64-apple-darwin/aiken check -D)`: **219 checks, 0 errors, 0 warnings**.
- `node dist/src/cardano/phase3-cli.js all`: 9 synthetic scenarios returned their expected outcomes under `SIMULATED_LOCAL` (valid, superseded, suspended, rotated, compromised, revoked, tampered bundle, missing evidence, multi-case).
- `npm audit --audit-level=low --json`: **0 vulnerabilities**.
- Gitleaks source snapshot including untracked Phase 3 files: 3 default-rule alerts in the pre-existing public governance credential and synthetic public signatures, unchanged from Phase 2 triage; **0 confirmed secrets**. Report is in ignored `.toolchains/p3-acceptance/scan-final.json`.

Additional negative cases include recomputed public bundle checksum not elevating trust beyond `UNKNOWN`, malformed bundle recovery, missing/wrong registry snapshots and signer declarations, AEAD tag alteration, ciphertext swapped across cases, missing key, symlinks, wrong permissions, 7-day expiry and deletion. Documentation and local checks are not live network receipts.

**Not yet accepted:** real Phase 3 Aiken validator deployment and script-cost measurement; live rotation, suspension, issuer withdrawal and governance withdrawal under restricted registry; independently authenticated lifecycle history and portable on-chain verification; OS Keychain master-key integration; cold pinned-toolchain reproduction; deployment-specific secret scans. Keep Phase 3 `INCOMPLETE` until required gates pass or explicitly revise the competition MVP scope.
