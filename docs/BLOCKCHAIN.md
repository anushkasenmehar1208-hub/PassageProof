# Blockchain and signed-document protocol

Protocol v1 has local P1 encoding, cryptography, manifest validation and P2.1 pilot validators. Preprod evaluation and deployment remain later gates. [PROJECT_STATUS.md](../PROJECT_STATUS.md) owns actual status. Byte encodings and invariants below are a specification to test, not invented SDK methods. Any change requires an ADR and new compatibility vectors before use.

## 1. Trust roots and guarantees

Cardano records issuer authorization and a single sequential state for each document. A state token is an application identity marker, not a financial asset, worker credential, or transferable ownership right. Do not add marketplace/token-sale metadata.

The verifier starts from a **pinned deployment manifest** delivered with the repository/release through a trusted channel. A bundle cannot nominate its own trust root. The manifest records protocol version, network and network magic, deployment ID, governance payment key hash, registry seed input, registry validator hash, registry policy parameters/ID/name, document validator hash, document mint template hash, compiler/stdlib versions, blueprint digest, source revision, and bootstrap transaction ID. Missing values remain absent until real deployment; never invent transaction hashes.

### Reproducible release artifacts

P1.2 must freeze a manifest schema covering each of the four script templates: source path and validator/handler identifier; immutable source commit plus source-tree digest; compiler executable/version/checksum, stdlib/dependency locks, build flags and exact build instructions; Plutus language version (proposed V3, subject to compatibility tests); complete blueprint; and the exact serialized **unapplied** script bytes. Identify the serialization layer explicitly (Flat/UPLC payload versus CBOR-wrapped bytes); retain checksums for each named artifact. A template hash without the template bytes is insufficient. [CIP-57](https://cips.cardano.org/cip/CIP-0057) describes blueprints and parameter schemas; it does not itself establish a trusted deployment.

For every instantiated script, retain ordered parameter names/types, their actual values and Plutus Data encodings, exact parameter application order, applied script bytes, ledger script hash/policy ID, and derived address/asset name. Record network address tag and magic separately. Follow the dependency order in section 4; never hash a JSON blueprint or an extra CBOR wrapper as though it were the ledger script. Use the pinned ledger-compatible library for language-tagged script hashing and test against a second documented derivation route. P1.2 fixes the parameter ABI; P2 supplies actual artifacts and chain receipts. A per-document policy is reproducible from its pinned mint template, seed, and other immutable parameters without our database.

Release acceptance requires two checks in a clean environment: reproduce script bytes from pinned source/toolchain, then independently apply parameters and derive all policy IDs, script hashes, addresses and asset names from the released artifacts. Fail on missing bytes, a changed parameter/order/language tag, or any mismatch. Archive the public manifest, checksums and receipts together. Publish the trusted manifest digest through the trusted release channel, not through a supplied bundle; retain explicit retirement notices for replaced deployments. A checksum proves artifact identity, not issuer legitimacy or chain inclusion.

One synthetic issuer registry is enough for the MVP. The design can instantiate another registry later; it does not require a shared mutable list of all issuers. Each issuer has one active document signing key and one active Cardano transaction-authorizing payment key. A separately held governance key controls enrollment and key lifecycle. The prototype trusts Team Lunafy's governance process for this key-to-issuer association. It does not establish a government-issued identity.

Two cryptographic checks have distinct purposes:

- Detached standard Ed25519 signature over the protocol digest: portable issuer attribution, independently verifiable outside a wallet or web app.
- Cardano required transaction signer: permission to spend/mint state under the current registry. Wallet login or an HTTP role alone cannot grant on-chain permission.

Historical authorization is derived from the registry UTxO actually referenced by the anchoring transaction, not from today's key or an untrusted bundle field. Current restrictions are checked separately. Blockchain inclusion time orders records; an issuer-supplied date is not trusted time or evidence of when a contract was legally executed.

## 2. Private commitment and exact signature bytes

Use SHA-256 and standard Ed25519. Aiken's [crypto reference](https://aiken-lang.github.io/stdlib/aiken/crypto.html) documents SHA-256 and Ed25519 verification. [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032) specifies the signature primitive. Cross-runtime vectors must verify our message encoding and key serialization.

Notation: `||` concatenates bytes; quoted domains are exact UTF-8 ASCII including the final NUL byte `\0`; integers are unsigned big-endian of the specified width; hex strings in JSON decode to bytes before hashing. Do not hash the ASCII spelling of hex. All asset names in this protocol are exactly 32 bytes; policy IDs are 28 bytes. Public keys are 32 bytes; signatures are 64 bytes. Counters are encoded as u64 but v1 accepts only 0..2^63−1, preventing SQL signed-integer and JavaScript-number ambiguity. JSON counters are decimal strings; implementations use bigint/validated byte encoding.

```text
fileDigest = SHA256(exact original file bytes)
metadataDigest = SHA256(UTF8(JCS(privateMetadata)))
opening = fresh CSPRNG 32 bytes for EVERY revision
commitment = SHA256(UTF8("PassageProof:commit:v1\0")
                    || opening || fileDigest || metadataDigest)
```

`privateMetadata` has exactly these fields: `schemaVersion: "1"`, `mediaType: "application/pdf"`, `documentType: "offer" | "contract" | "fee_receipt"`, `byteLength: decimal string`, and `claimedIssuedAt: RFC3339 string | null`. The claimed time is an issuer assertion only. Unknown fields, duplicate JSON keys, invalid Unicode, and noncanonical encodings are rejected. Text normalization is not applied to the PDF or to signed strings. [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785) defines JCS; ordinary `JSON.stringify` is not a canonicalization specification. Extracted text and AI fields are deliberately outside this commitment.

### Canonical input profile

These rules are normative for P1.1, including imports and local signing; broader application formats cannot silently relax them:

- Unsigned integer transport is an ASCII string matching `^(0|[1-9][0-9]{0,18})$`, followed by the field's range check. Reject whitespace, signs, leading zeroes except `"0"`, fractions, exponent notation, non-ASCII digits, empty strings and JSON numbers. Counters/key epochs/registry revisions are 0..9223372036854775807; document revisions are 1..9223372036854775807. Network magic and seed output index fit 0..4294967295; the configured network magic must also equal the pinned deployment. Schema version is the literal string `"1"` in JSON and integer 1 encoded as u16. JSON header actions are exactly `"issue"` or `"revise"`, mapped to u8 1 or 2; revocation is not a signed revision header.
- Validate string type, grammar and length **before** `BigInt(string)`, then bounds before fixed-width encoding. Internal counters use bigint; never pass through `Number`, `parseInt`, floating-point arithmetic or a lossy database adapter. Round-trip bigint to its base-10 string must reproduce the input exactly. Reject increment at the maximum; never wrap. Aiken uses bounded integer values with the same ranges and fixed big-endian widths.
- Decode input JSON with strict UTF-8: reject a BOM, overlong/invalid sequences, surrogate code points and replacement-on-error decoding. After JSON escape processing, reject unpaired UTF-16 surrogates and duplicate member names (including escaped spellings of the same name) at every object level. Valid Unicode scalar values remain unchanged; no NFC/NFD normalization. This validation precedes ordinary object construction that could discard duplicate keys.
- Parse exactly one JSON value and consume the whole input except JSON whitespace (`SP`, `TAB`, `LF`, `CR`). Reject a second value or trailing non-whitespace. Validate required fields, types, enums and unknown fields before JCS. For private metadata, cap input UTF-8 at 4096 bytes; all values are the specified strings or the permitted null, never numeric JSON. Wire whitespace/member order/valid escape choices may vary; JCS produces the one hashed representation. Canonical artifact bytes themselves must equal the JCS output, with no BOM, whitespace suffix or newline. Do not reject valid wire JSON solely for pretty printing.
- Timestamp profile: exactly `YYYY-MM-DDTHH:mm:ss.sssZ` (24 ASCII bytes), a real Gregorian date in years 0001..9999, hours 00..23, minutes/seconds 00..59, and exactly three fractional digits. Reject timezone offsets, lowercase markers, leap seconds, missing fractions, extra precision and invalid dates; do not silently normalize. `claimedIssuedAt` may instead be null. Application UTC timestamps use this profile too; chain slots remain distinct integers.
- `byteLength` uses the same unsigned grammar, is at most 10485760 (10 MiB), and **must equal the original file byte count** at signing and opening verification. Hash the original bytes, not decoded text. Hash primitives have empty/one-byte test vectors; those bytes are not accepted as valid PDF uploads.
- Binary JSON fields are exact-length lowercase hex with no prefix, separator or whitespace; decode once. Fixed binary decoders consume exactly the expected length and reject trailing bytes. Reject unsupported schema, action, algorithm or message-scheme labels rather than guessing an encoding. Issue requires revision 1 and a zero predecessor; revise requires revision at least 2 and the actual prior header digest. Typed datum/redeemer decoding must reject extra/missing fields and unknown constructors.

Golden vectors must expose canonical metadata UTF-8/hex, original byte length and file digest, metadata digest, opening, commitment preimage/digest, each header field's bytes, full header/digest, public key and signature, and asset-name/enrollment preimages/digests. Only deliberately public synthetic fixtures may contain openings or disposable signing material. See [protocol tests](TESTING.md#protocol-vectors).

Document asset name:

```text
docName = SHA256(UTF8("PassageProof:doc-id:v1\0")
                 || mintSeedTxHash32 || mintSeedOutputIndex_u32)
```

The registry name uses the same construction with domain `PassageProof:registry-id:v1\0` and its bootstrap seed. A random 32-byte deployment ID distinguishes deployments. The testnet magic and deployment ID are immutable validator parameters as well as signed fields.

The header is this exact ordered byte sequence:

| Order | Field | Bytes |
| --- | --- | --- |
| 1 | UTF-8 `PassageProof:revision:v1\0` | Fixed domain length |
| 2 | Protocol schema version = 1 | u16 |
| 3 | Cardano network magic = 1 for Preprod | u32 |
| 4 | Deployment ID | 32 |
| 5–6 | Registry policy ID, registry asset name | 28 + 32 |
| 7–8 | Document policy ID, document asset name | 28 + 32 |
| 9 | Action: 1 issue; 2 revise | u8 |
| 10 | Document revision, starting at 1 | u64 |
| 11 | Previous header digest; all zero bytes for revision 1 | 32 |
| 12 | New private commitment | 32 |
| 13 | Active signing key epoch, starting at 0 | u64 |

`headerDigest = SHA256(headerBytes)`. Sign exactly these 32 digest bytes with ordinary Ed25519, **not** Ed25519ph, a COSE wrapper, a text message, or a wallet-derived extended key. Store `signatureAlgorithm: "Ed25519"` and `messageScheme: "PassageProof-v1-SHA256-header"` in the private bundle. The validator reconstructs the header from constrained datum/action fields, then verifies the signature against the authenticated registry key. It never parses JSON.

The revision domain is 25 bytes including NUL and the full v1 header is exactly 264 bytes. The commitment preimage is 119 bytes; document-name and registry-name preimages are 59 and 64 bytes respectively. These lengths are assertions in the golden vectors, not permission to ignore field validation.

### Ed25519 verification profile

TypeScript generates signatures with a vetted library/runtime. Aiken independently reconstructs the header or enrollment digest from typed fields and verifies the **same** 64 signature bytes; it does not implement signing. Verify the raw 32-byte message digest, never its hex text. Public-key import/container conversion must round-trip the same raw 32-byte key; private key containers are local implementation details and never part of a bundle.

The required rejection corpus includes `S >= L` (where `L` is the RFC 8032 subgroup order), noncanonical encodings of R/public key, invalid/off-curve points, identity/small-order R or public-key points, invalid public keys of otherwise correct length, wrong messages/keys and malformed lengths. Do not reduce S or normalize an invalid point into an accepted value. Enrollment must reject unusable keys even if a permissive verifier would accept a degenerate proof of possession. Use vetted primitives and published adversarial fixtures, not custom curve implementations.

P1.1 records raw runtime behavior and the normalized protocol outcome for every vector. Both protocol boundaries must reject forbidden inputs; an Aiken evaluation failure counts as rejection only when explicitly expected by that negative test. Off-chain exceptions become a bounded invalid-input result; unsupported/missing crypto becomes `unavailable`, never valid. Unexpected exceptions on valid vectors fail the suite. If the pinned Cardano/Aiken primitive and the chosen off-chain implementation cannot meet this profile consistently, **P1.1 is incomplete and v1 cannot freeze**: resolve compatibility through a documented vetted solution, not an off-chain-only check that leaves an on-chain bypass. No current runtime compatibility is asserted here.

This binds the signature to the document identity, deployment/network, revision, predecessor, commitment, and key epoch. Signing an arbitrary hash without checking these bindings is insufficient. Neither `fileDigest`, `metadataDigest`, `opening`, file name, document type, nor claimed issue date is sent in the datum, redeemer, metadata, or logs. Public header/signature reveal no raw file digest but remain linkable to the public state.

## 3. Public state schemas

Plutus Data encoding: each datum is constructor 0 with fields in the order below. Status values are constructor tags with no fields. `Option<u64>` uses `None = constructor 0 []`, `Some = constructor 1 [integer]`. The protocol codec must fix and test this explicitly; do not assume an SDK's default Option encoding matches.

```text
RegistryDatum (ordered fields)
  schemaVersion(1), deploymentId(bytes32), registryPolicy(bytes28), registryName(bytes32),
  registryRevision(u64, initially 0), keyEpoch(u64, initially 0),
  documentPublicKey(bytes32), transactionKeyHash(bytes28),
  status(Active=0 | Suspended=1 | Revoked=2), unsafeThroughEpoch(Option<u64>)

DocumentDatum (ordered fields)
  schemaVersion(1), deploymentId(bytes32), registryPolicy(bytes28), registryName(bytes32),
  documentPolicy(bytes28), documentName(bytes32), revision(u64, initially 1),
  commitment(bytes32), previousHeaderDigest(bytes32), headerDigest(bytes32),
  keyEpoch(u64), status(Active=0 | Revoked=1)
```

### Canonical codec boundary

The TypeScript codecs read/write the Plutus V3 `serialiseData` byte profile for this bounded subset. Tags 0–6 use CBOR semantic tags 121–127. Constructor fields use a definite empty array or an indefinite nonempty array. Unsigned integers and definite byte strings use their shortest argument forms. All v1 byte strings fit within 64 bytes. The decoder consumes one complete item and rejects alternative CBOR forms, extra fields, unsupported types/tags, and unbounded inputs. Off-chain limits are 1,024 encoded bytes, 13 fields per constructor and four nested levels beneath the root. The limits cover every v1 datum/redeemer/parameter and apply to this codec, not to every legal ledger Data value. [CIP-42](https://cips.cardano.org/cip/CIP-0042) documents the native serializer.

Aiken consumes ledger-decoded `Data`, checks the exact constructor tree and domain widths/counter bounds, and emits bytes through `serialise_data`. Aiken cannot inspect the discarded original CBOR framing. TypeScript's CBOR framing checks apply wherever PassageProof directly accepts serialized blobs. Structural codecs do not establish authorization, reconstruct the signed header from chain context, enforce successor relationships or authenticate the state token. A redeemer tag is interpreted only within its validator purpose. For example, document issuance and revision both have tag 0 with one signature field under different validator purposes.

Both UTxOs carry exactly one state token and enough ADA for the current protocol's minimum UTxO requirement. ADA locked there is an operational deposit, never a worker payment. Initial mint policies and continuing spends allow only ADA plus that state's token in the state output. Extra donated UTxOs at the same script address are not state.

Redeemer concepts (tag order fixed here; implementation codec must test): registry `Rotate=0 [newKeyProof]`, `Suspend=1 []`, `Resume=2 []`, `MarkCompromised=3 [throughEpoch]`, `Revoke=4 []`; document `Revise=0 [signature64]`, `Revoke=1 []`; registry bootstrap mint `Bootstrap=0 [newKeyProof]`; document mint `Issue=0 [signature64]`. New fields/keys come from the constrained output datum, not unbound duplicated redeemer values. All other constructor tags and script purposes fail.

## 4. Script templates and dependency order

Four small Aiken templates, avoiding recursive script-hash dependencies:

1. `registry_state`: parameters = deployment ID, network magic, governance payment key hash. Preserves immutable asset identity from its input datum; only governance can operate it.
2. `registry_bootstrap`: parameters = bootstrap seed input, registry validator hash, deployment/network, governance key. Mints its derived name once and validates the entire initial registry output.
3. `document_state`: parameters = authenticated registry asset, registry validator hash, deployment/network, governance key. Preserves its input's document asset identity.
4. `document_mint`: parameters = fresh seed input, document validator hash, authenticated registry asset and validator hash, deployment/network. A separate policy instance per document mints its derived name once, validating the entire initial document output and signature.

### Parameter ABI and manifest v1

Apply parameters in the order shown. `bytes28` and `bytes32` are Plutus byte strings. `u32` is a Plutus integer from 0 through 4294967295. A seed reference is constructor 0 with transaction ID bytes32 followed by output index u32. It matches the pinned stdlib's `OutputReference` layout. A registry asset is constructor 0 with policy bytes28 followed by asset name bytes32.

| Template | Ordered external parameter names |
| --- | --- |
| `registry_state` | `deploymentId`, `networkMagic`, `governancePaymentKeyHash` |
| `registry_bootstrap` | `seed`, `registryValidatorHash`, `deploymentId`, `networkMagic`, `governancePaymentKeyHash` |
| `document_state` | `registryAsset`, `registryValidatorHash`, `deploymentId`, `networkMagic`, `governancePaymentKeyHash` |
| `document_mint` | `seed`, `documentValidatorHash`, `registryAsset`, `registryValidatorHash`, `deploymentId`, `networkMagic` |

The manifest is a canonical UTF-8 JCS JSON document limited to 4 MiB. Its v1 application fields use strings for versions, IDs and unsigned counters. Named artifact descriptors retain a repository-relative path, lowercase raw byte hex and SHA-256. Blueprint bytes are preserved as emitted by Aiken. Script descriptors select raw Flat or one definite canonical CBOR byte-string wrapper. The schema checks the wrapper and supported Flat version header. It compares template payloads and ordered schemas against the linked CIP-57 blueprint, using the snake_case forms of the parameter names above. Manifest application values and canonical parameter CBOR must agree with each other and with the declared deployment and prior instances. Each document mint instance adds one distinct seed and policy. Schema completeness requires at least one document mint instance and a registry bootstrap transaction identifier.

The source descriptor records the 40-hex Git commit and the SHA-256 of the source archive bytes produced by the recorded build procedure. The compiler descriptor records the exact executable version and binary digest. The build record includes repository-relative working directory and literal argument vector, with flags recorded in the same order. Treat those values as descriptive evidence. A verifier must never execute commands merely because a manifest supplies them.

A successfully decoded manifest establishes structural and internal consistency. Trust still requires pinning the release digest via the trusted channel. Full UPLC decoding/application, actual ledger policy and address derivation, bootstrap receipt verification and independent build reproduction remain P2/release acceptance. Address fields are checked for Preprod textual shape at P1.2. The P1.2 test artifacts are synthetic examples and cannot be used as deployment roots.

Compute these in order. The policy ID stored in a new datum must equal the mint policy's own ID; it is not a spending-validator parameter. This avoids a policy-hash ↔ spending-script-hash cycle. A hostile party can lock a counterfeit token at the same address; verifiers authenticate bootstrap/mint provenance, recompute the document mint policy from the trusted template and seed, and follow the unique token. They must not accept “correct script address” or “datum says issuer X” as identity.

Each mint consumes a particular existing UTxO as a normal input, which cannot be consumed twice. The policy permits exactly +1 of the derived name and no other mint/burn under its policy. Burning/closing is unsupported, including after revocation: preserve the final tombstone token and deposit for the demo. Initial mint validation is mandatory because a spending validator does not execute when an output is merely created.

Scripts are immutable. P2 may deploy a limited pilot in which unimplemented lifecycle actions always fail. Adding P3 lifecycle logic changes script hashes and dependent policy IDs: deploy a fresh registry/document set under a new deployment ID and manifest, and replay the issue/verify/revise slice before accepting it. Preserve pilot manifests/receipts as historical evidence, visibly retire their use in the demo, and never treat them as validation of new scripts. This is a new synthetic demonstration lineage, not an in-place migration or a change to the old ledger. If the complete validators already passed P2 tests, P3 can keep that deployment only if its artifacts are byte-identical.

### P2.1 local pilot boundary

The locally built pilot implements registry bootstrap, registry reference authentication, document issuance and document revision. Registry spending and document revocation fail closed in the pilot. The full lifecycle remains P3 and requires a fresh deployment if the scripts change.

The pilot uses enterprise script addresses. Input/output uniqueness counts a payment credential even if a candidate changes its stake credential, and counts the selected state asset even if it moves to a different credential. The selected state output must use the exact expected address, one state NFT and positive lovelace, with no other assets. Revision preserves at least the input lovelace and permits no mint/burn under the document's policy. Positive lovelace is a script check. The transaction builder and ledger must separately enforce the current minimum UTxO rule.

The local evidence generator applies the declared ABI to synthetic seeds, derives V3 script hashes independently, and compares both enterprise addresses and policy IDs to Aiken CLI results. Its output under `evidence/p2.1/` is explicitly synthetic local evidence. It contains no bootstrap receipt and is unsuitable as a deployment manifest. The network magic constant binds the signature context. Provider and wallet checks remain necessary before an actual Preprod operation.

## 5. Registry authorization and lifecycle

Bootstrap requires the governance transaction signature, the proposed issuer transaction key signature, correct seed consumption, exactly one canonical output at the registry address, epoch/revision 0, Active status, no unsafe epoch, all field/asset bounds, and proof of possession of the new Ed25519 key.

New-key possession digest for bootstrap/rotation:

```text
SHA256(UTF8("PassageProof:enroll:v1\0") || networkMagic_u32 || deploymentId32
       || registryPolicy28 || registryName32 || newEpoch_u64
       || newTransactionKeyHash28 || newDocumentPublicKey32)
```

Verify a standard Ed25519 signature by the proposed new key over that digest. All fields come from the actual new registry output. Never reuse the revision-signing domain.

The enrollment domain is 23 bytes including NUL; its full preimage is 187 bytes. Enrollment field substitution and cross-domain signatures are P1.1 vectors.

Every registry spend requires governance, increments `registryRevision` exactly once, preserves the registry asset/deployment/schema and script address, preserves the state token, forbids mint/burn of it, preserves at least the input ADA, and has exactly one continuing registry output. V1 rejects multiple registry state inputs at that validator in one transaction. All lengths/counter bounds and allowed state-output assets must remain valid. Only these transitions are valid:

| Action | Preconditions | Allowed changes |
| --- | --- | --- |
| Rotate | Not Revoked; governance + new issuer wallet signatures; valid new-key possession proof; each proposed key differs from its corresponding current key | keyEpoch +1, new document key and transaction key; status/unsafe marker unchanged |
| Suspend | Active | status → Suspended |
| Resume | Suspended, current epoch not marked unsafe | status → Active |
| MarkCompromised | Not Revoked; specified epoch ≤ current epoch and strictly above prior unsafe marker | unsafeThroughEpoch increases; status → Suspended |
| Revoke | Active or Suspended | status → Revoked permanently |

Other fields remain unchanged for each action. `unsafeThroughEpoch = n` conservatively distrusts every signing epoch ≤ n; no backdating or selective removal of this marker is possible. To recover: mark compromised/suspend, rotate to a fresh key and wallet, then resume. Old signatures remain mathematically checkable but must show “key history marked compromised.” A normal rotation without compromise does not invalidate historical signatures. Governance-key recovery/rotation is out of MVP scope; loss or compromise requires an explicitly new deployment and trust root, never silent replacement.

### Fresh-key recovery and bounded history

For this demo, compromise of either issuer key retires **both** keys of the affected epochs. Fresh means a locally generated document key from a vetted CSPRNG-backed library and a newly created testnet wallet, neither reused from this issuer's earlier registry epochs. Possession proofs demonstrate control, not secure generation. Never accept a new epoch number as evidence of fresh key material.

The contract enforces inequality with the immediately preceding document public key and transaction key hash on every rotation. It does not store all historical keys. Before governance signs bootstrap for a replacement deployment, rotation, or resume, the local tool reconstructs the canonical registry lineage from the pinned bootstrap to its current unspent output, collects key pairs by **distinct key epoch**, and derives compromised pairs from `unsafeThroughEpoch`. Check each proposed key separately against every earlier epoch (a stronger no-reuse policy), plus any retained known-compromised records from retired trusted deployments. Rotation compares candidate epoch N+1 against epochs 0..N; resume compares its unchanged current epoch N against epochs 0..N-1 and separately requires N to be safe. Repeated states within the same epoch (suspend/mark/resume) are not key reuse. A replacement bootstrap checks the authenticated retired deployment history rather than treating new epoch 0 as an empty history. Recheck against the exact registry input being signed; a spent input requires rebuilding and rechecking.

Limit this demo's history scan to at most 256 registry transitions per deployment, with bounded requests/timeouts; needing a 257th transition, incomplete history, duplicate/cyclic output references, or stale/disagreeing observations blocks governance signing. Do not truncate history or treat a cache as proof of absence. A deployment beyond that operational bound requires a separately reviewed strategy/new root, not a growing on-chain blacklist. No such size has been measured.

The verifier independently checks key reuse against authenticated history. Reuse of either key from a compromised epoch yields `keyStatus: compromised` for the new epoch too, despite its larger number; incomplete history yields `unknown`. The governance process remains trusted: a compromised governance signer could bypass the tool's historical check, so **global historical freshness is not an on-chain guarantee**. Immediate predecessor inequality, possession, authorization, epoch bounds and suspension remain enforced on-chain. Tests must distinguish contract enforcement from governance/verifier enforcement.

## 6. Document contract invariants

For issue and revision, find exactly one reference input containing the pinned registry token at the pinned registry script, decode its bounded datum, require Active status, an unflagged current epoch, the corresponding required transaction signer, and the document signature. A same-transaction registry spend/rotation plus document action is unsupported; require the registry as a reference, never a spending input. A stale reference spent by a registry update cannot authorize a later transaction. Reference inputs and inline datums are documented by [CIP-31](https://cips.cardano.org/cip/CIP-0031) and [CIP-32](https://cips.cardano.org/cip/CIP-0032).

| Operation | Mandatory invariants |
| --- | --- |
| Issue | Consume mint seed; mint +1 derived token; exactly one output carrying it at expected validator; schema/deployment/registry identities correct; policy ID equals executing policy; revision 1; zero predecessor; Active status; key epoch matches registry; recomputed header digest and signature valid |
| Revise | Spend exactly one canonical document state; input Active; current registry/key authorized; recreate exactly one state at identical address with same asset and immutable identity; revision +1; previousHeaderDigest = input.headerDigest; recompute new header; current epoch; valid signature; status Active; commitment differs; mint/burn of document token = 0 |
| Revoke — issuer branch | Spend Active document; authenticate current registry reference; require registry Active, current epoch not compromised, and its authorized current transaction signer; preserve all document fields except status → Revoked; no detached document signature; preserve token and deposit |
| Revoke — governance branch | Spend Active document; authenticate current registry reference; require pinned governance transaction signer; registry may be Active, Suspended or Revoked and epoch may be compromised; preserve all document fields except status → Revoked; preserve token and deposit; no issuer signatures required |
| After revoke | No revision, transfer, burn, close, or reactivation |

Additional constraints: validate all byte lengths and integer bounds; reject inline-datum absence or malformed constructors; preserve at least the input ADA deposit in continuing output; no unsupported fallback handler; only one document state input/output per transaction in v1 (reject batch/multiple-satisfaction patterns). Fees come from separate wallet inputs. The issuer cannot withdraw a state deposit or redirect its token. A verifier treats governance revocation as an administrative withdrawal, not a forged issuer signature.

Both revocation branches require zero mint/burn of the state token, the same immutable identities/address, and exactly one continuing tombstone. Authorization is `governanceSigned OR (registryActive AND currentEpochSafe AND currentIssuerSigned)`, never `(governanceSigned OR currentIssuerSigned)` followed by a permissive status check. The issuer branch deliberately remains wallet-only withdrawal; theft of that wallet can revoke while it is Active, but confirmed suspension contains that authority. Pending suspension cannot undo a previously ordered withdrawal. Tests cover every registry status, safe/unsafe epoch, wrong/old/missing signer, stale/fake reference, and every attempt to alter content or revive a tombstone; governance-only revocation must succeed even after registry revocation.

The contract prevents two accepted successors of the same consumed state. It cannot stop an issuer creating another document identity for a similar file, lying in the original, or signing unfavorable terms. The worker must compare the expected document asset from their bundle. An authorized revision also does not prove worker consent.

## 7. Wallet, building, submission, and freshness

Proposed Cardano network: **Preprod, network magic 1**. The [Cardano network guide](https://developers.cardano.org/docs/get-started/testnets-and-devnets/) identifies Preprod and Preview separately. [CIP-30](https://cips.cardano.org/cip/CIP-0030) defines wallet enablement, transaction signing, and the base network ID; base `getNetworkId()` returns testnet vs mainnet, not a reliable Preprod-vs-Preview discriminator.

- Require testnet address/network tags AND a Preprod-pinned provider/configuration. Check wallet UTxOs exist on that network; use a tested wallet-specific network indication if available. Reject ambiguity rather than guessing. Never derive Preprod solely from `addr_test` or network ID 0.
- Use Mesh behind a narrow adapter; export Aiken blueprints, derive script hashes, and freeze serialization with golden tests. Prefer inline datums; reference scripts are optional optimization only after measuring.
- Fetch current protocol parameters for min ADA, fees, size, execution budgets, collateral, and validity intervals. Do not hardcode a fee, a transaction-size ceiling from memory, or a tutorial's budget.
- Evaluate before signing/submission; display decoded expected state changes, change addresses, required signers, maximum fee, collateral at risk, and validity range. Exclude unrelated outputs/assets. Server revalidates the signed transaction body against the prepared intent; only witnesses may be added.
- Use a finite validity window (initial target: approximately 10 minutes), bounded by the provider's network time/slot conversion. Expired plans require rebuilding and signing again. Losing a state-UTxO race returns a conflict, not an automatic new revision.
- Persist `prepared → submitted → in_ledger → confirmed`; failures include `expired`, `rejected`, `conflict`, `rolled_back`, and `unknown`. Submission timeout is unknown: query by transaction ID before resubmitting identical bytes. Changing a body creates a new intent requiring review/signature.
- Demo confirmation policy: at least 3 blocks of depth, explicitly a UX policy rather than absolute finality. Store block hash/height and recheck canonical inclusion/current token on every current-status verification. A provider view older than 120 seconds is stale. A rollback demotes prior confirmation, invalidates derived current-state caches, and triggers reconciliation from the last known common checkpoint. If fork history is unavailable, rescan the small deployment from bootstrap.

The source-of-truth hierarchy is ledger → authenticated chain projection → app display. Lack of current chain data yields `unknown`; a saved receipt is historical evidence only.

### P2.2 unsigned bootstrap runbook

The adapter pins Koios Preprod API v1 and requests genesis magic, fresh tip, ledger parameters, public UTxO/transaction/datum records and Ogmios evaluation. It rejects redirects, stale observations and ambiguous UTxO results. Blockfrost remains a candidate when a Preprod project ID is provisioned. [Koios API](https://www.koios.rest/api.html) · [Ogmios evaluation](https://ogmios.dev/mini-protocols/local-tx-submission/#evaluating-transactions)

For the dedicated macOS Preprod setup, `tools/cardano/preprod_key_vault.swift` creates three distinct Ed25519 roles in the local login Keychain. The helper emits only public role metadata and refuses to overwrite existing roles. Keep the helper and public bootstrap files in the owner-only `~/Library/Application Support/PassageProof/preprod-p22/` directory. The `preprod-wallet init` command derives an immutable public profile from the role metadata against the Preprod provider. Preserve that profile across retries.

At the [official Cardano faucet](https://docs.cardano.org/cardano-testnets/tools/faucet), choose **Preprod Testnet** and **Receive test ADA**. Request funds separately to the issuer payment address (seed) and governance payment address (collateral). Wait for three blocks of depth and discover unspent outputs using the pinned Node toolchain from the workspace root:

```sh
vault="$HOME/Library/Application Support/PassageProof/preprod-p22"
node dist/src/cardano/preprod-wallet.js discover "$vault/roles.public.json" \
  "$vault/deployment.public.json" "$vault/run.preprod-config.json"
```

Discovery writes the new config only if exactly one eligible output per role is found. If several outputs qualify, choose explicit references from the observed eligible results. Discovery rereads each output by reference. The enrollment and prepare commands verify the selected references and protocol requirements again.

Prepare a private local `run.preprod-config.json` outside Git with the following **public values only**. Use owner-approved synthetic testnet identities:

| Field | Format |
| --- | --- |
| `deploymentId` | 32-byte lowercase hex deployment identifier |
| `governancePaymentKeyHash`, `issuerPaymentKeyHash` | Two distinct approved Preprod payment key hashes, 28 bytes each |
| `issuerPublicKey` | Raw document Ed25519 verification key, 32 bytes |
| `seed`, `collateral` | Explicit distinct `txid#index` references on Preprod. Each must be a confirmed plain lovelace output controlled by one of the two approved payment keys |
| `enrollmentProof` | Raw 64-byte Ed25519 signature on the detached enrollment digest. Include only for `prepare` |

Build with pinned Node/npm and use pinned Aiken on PATH:

```sh
npm ci --ignore-scripts --no-fund
npm run build
node dist/src/cardano/preprod-cli.js enrollment ./run.preprod-config.json
node dist/src/cardano/preprod-cli.js prepare ./run.preprod-config.json ./run.bootstrap-review.json
```

The enrollment command checks both outputs and derives the public digest. The two commands use different config stages. Provide the detached proof from the separately held document key before the second command. The prepare command requires agreement between Aiken/Python and Mesh artifact application. It checks the pinned script witness bytes, signer set, datum, mint, fee, minimum ADA, execution budget, collateral return and bounded validity. Local Scalus and live Ogmios evaluation must succeed. The command rereads both inputs and parameters before writing a new 0600 review file. The transaction has no payment-key witnesses. Any transaction signing or submission requires explicit owner approval.

The default Preprod validity window is 600 slots. Append `--one-hour-review` to `prepare` when the owner needs more time for review. This opts into 3,600 slots and records the exact bounds of the evaluated body. Recheck the inputs, parameters and remaining validity before any later authorized signing or submission.

The checked public history outputs under `evidence/p2.2/` demonstrate provider capabilities. They are third-party outputs and may not serve as PassageProof funding. Use a new allowed configuration and fresh ledger parameters for each actual review. If the provider is unavailable or the inputs cannot be resolved, resolve that condition before producing a live artifact.

### P2 pilot first issuance preparation

After bootstrap confirmation, authenticate the registry against the independently pinned deployment, confirmed transaction body and NFT. The immutable pilot accepts its checked bootstrap output `#0` as a read-only reference. Verify the current unspent asset lookup, confirmed inclusion, exact inline datum bytes and Active epoch-0/revision-0 status. The builder's root includes the inline datum hash derived from that verified transaction. Never derive it from the candidate reference alone.

The local `prepareIssueHeader` function in `packages/protocol/src/cardano/issue.ts` derives the document state address and seed-specific Plutus V3 policy/name, validates distinct confirmed funding inputs and prepares the revision-1 header bytes and digests. The first pilot uses issuer change as the mint seed and the dedicated governance UTxO as collateral. The issuer payment key is required by the script. The governance payment key is also required by this builder because its UTxO supplies collateral. The governance role does not sign the document header.

Review the synthetic PDF commitment and exact 32-byte header digest before authorizing a detached issuer-document Ed25519 signature. The `buildUnsignedIssue` function requires that valid signature before it can return transaction CBOR. The resulting transaction carries the signature in the mint redeemer and has no payment witnesses. Refresh all references and protocol parameters for construction, evaluate with the compiled validator and current Preprod node, and review the fee, collateral and complete body before requesting payment signatures. Approve submission separately. If the seed changes, rederive the policy, asset name and header and obtain a new document signature.

The issue builder defaults to 600 slots and accepts an explicit `validitySlots: 3600` for owner review. It rejects other windows. Refreshing slots changes the transaction body hash. The detached document signature can be reused when independently reconstructed header bytes and the registered key exactly match the approved header and key. Verify and review the fresh body before any separately approved payment signing.

Keep submitted CBOR distinct from provider reconstructions. The Koios response for this bootstrap omits CBOR tag 258 from the Plutus V3 script set. The audit permits only that observed encoding difference while requiring byte-identical body, payment witnesses, redeemer, script payload and validity flag, plus independent verification of both signatures. A local canonical v1 manifest candidate binds the confirmed registry and includes the planned document policy. Its document instance has no issue receipt yet. It is not a published or independently provisioned release trust root.

## 8. Independent bundle and verifier

Private `VerificationBundleV1` includes schema/algorithm labels, trusted-deployment identifier (not a new trust root), document asset and mint seed, revision header, issuer signature, original metadata, private opening, file digest, relevant transaction IDs/output references, and an optional historical public-data cache. The original PDF is supplied separately. Raw keys in a bundle are hints only; authenticated registry history must agree. No wallet or issuer private key is exported.

Verification order:

1. Validate bounds, encoding, fixed algorithms, and deployment against independently trusted manifest.
2. Derive canonical mint policy/name from template+seed; locate issue transaction and unique state-token lineage; validate expected script addresses, datum, and chain inclusion through the selected read source.
3. Recompute raw bytes/metadata commitment and exact header digest; compare all bundle/header fields to the anchored datum.
4. Resolve the registry output referenced in that transaction, authenticate its token lineage to bootstrap, and check recorded key epoch and authorization. Verify the signature locally.
5. Walk document successors/current UTxO; distinguish valid historical version, latest version, and revoked document. Resolve current registry, including unsafe-epoch marker.
6. Emit fileMatch, signature, authorizationAtAnchor, revisionState, documentStatus, issuerStatus, keyStatus, externalEvidence, and chainObservation. Offline/stale results never imply current validity.

A revocation output retains the last header digest but is not a newly signed revision. Resolve the issue/revise transaction that originally introduced that header for its signature and historical registry reference; use the later revocation transaction only for current withdrawal status. Do not verify an old signature against a new key merely because revocation referenced a newer registry.

P2 must confirm the chosen provider exposes historical transaction inputs/reference inputs, outputs/datums, and asset state needed for this. If not, choose a documented provider/node route before claiming independence. The web API's own `verified` field is not evidence. CLI results must agree with local/browser verification vectors and a fresh chain query.

### First-issuance verification demo

Run from the repository root with the pinned Node version. This command verifies the existing synthetic revision-1 document and uses its existing encrypted opening and local AES storage key in the PassageProof vault. It can run without the issuing wallet, the PassageProof backend, or any signing keys.

```sh
npm run build
node dist/src/cardano/verify-first-issue-cli.js
```

The CLI accepts `--revision 1|2` (default 1) and `--pdf LOCAL_FILE` for checking another copy against the selected revision. It returns a JSON result with exit code 0 for `VALID`, 1 for `INVALID` and 2 for `UNKNOWN`. Evidence includes the provider tip, confirmed transaction references and depths, NFT identities, registry epoch, public commitment and header digest. It describes authorization under the demo registry. Hosted Koios observations establish inclusion and current UTxO state for this demo and remain a trust dependency.

The verifier pins the deployment and the bootstrap and issuance anchors in code. It reapplies the pinned blueprint, authenticates issuer key possession and both mints, and starts from the current document singleton. It follows the spend redeemer's ordered input back to the pinned issuance, checks each spent predecessor and its deposit, and verifies the reconstructed header, document signature and immutable registry reference for every link. The walk rejects cycles and stops at 256 successor transactions. Before opening either local file it rereads the tip and both live singleton lookups. A superseded PDF can return `VALID` with `revisionStatus: "superseded"` and a distinct current reference. Missing, stale, contradictory, shallow or unsupported history yields `UNKNOWN`. Failed protocol or signature checks yield `INVALID`. This CLI uses the local synthetic vault. The general portable-bundle format and lifecycle transitions are outside this fixed demo.

Independently replay both public mint scripts with the pinned Aiken executable. This command fetches historical inputs from Preprod and does not use the private PDF or opening.

```sh
node tools/cardano/verify_first_issue_aiken.mjs /path/to/pinned/aiken
```

### Revision-2 preparation and review

Run `node dist/src/cardano/revise-cli.js prepare` from the repository root. The command verifies the current revision-1 PDF and active registry, reads the live revision state, issuer fee input and governance collateral, and prepares the deterministic synthetic revision-2 PDF in the protected vault. It generates a fresh opening and an AES-GCM storage key on first preparation. Subsequent preparations reopen the same artifact, reproduce the original SHA-256 header with Python, and save a new owner-only review when the tip changes. The PDF and opening remain local.

The preparation report gives the detached signing digest and a size and fee quote using the network's maximum execution budget. It contains no transaction body hash or expiry. A detached issuer-document signature over that exact raw digest requires separate authorization. The header binds revision 2, the unchanged asset and epoch, the new commitment, and the original header digest. The transaction interval is set when the unsigned body is built.

After receiving a valid detached proof, run `node dist/src/cardano/revise-cli.js build LOCAL_PROOF_JSON /path/to/pinned/aiken`. The owner-only proof contains exactly `digest`, `publicKey` and `signature`, all lowercase hex. The command constructs a bounded **7,200-slot (two-hour)** unsigned revision body that spends the document and issuer fee input, references the registry, preserves the one NFT and the deposit, and returns change and conditional collateral. This review interval changes only the transaction validity fields and body hash; it does not change the signed document header, datum/redeemer formats, validator or NFT. The revision fee calculator reserves **320 bytes** above the unsigned envelope for both payment witnesses and serialization, while the previously exercised mint/issue reserve remains 220 bytes. It checks the exact output layout, redeemer pointer, collateral, protocol limits and privacy, then requires Scalus, Aiken and live Ogmios agreement and a fresh input/parameter recheck. The owner review records the exact body hash, fee, projected signed CBOR size, fee margin and expiry. Every actual signed CBOR still needs its own size/minimum-fee check. Payment signing and broadcast require separate exact-body approvals.

After a confirmed revision, run the verifier with `--revision 2` for the current PDF and with `--revision 1` for its historical predecessor. Until a confirmed successor exists, the revision-2 command returns `UNKNOWN`.

## 9. Optional Midnight feature: private agreed-fee bound

Purpose: prove that an issuer-attested synthetic fee is no greater than a publicly stated agreed cap, without disclosing its amount or receipt. This is **not** proof of a lawful fee, payment actually made, or an authentic job. Use a Midnight test network only; proposed Preprod subject to the current compatibility matrix and faucet availability.

Public record: opaque random record ID, a Cardano revision commitment as an explicitly issuer-attested link, immutable currency code, cap in minor units, fee commitment, active/revoked state, and consumed verifier challenges. Private witnesses: fee amount, fresh 32-byte opening, and issuer authorization secret used only for administrative circuits. Use bounded `Uint<64>` amounts ≤ 10^12 minor units; reject overflow, invalid currency codes, and mismatched units.

Conceptual Compact circuits (project-defined, not existing SDK APIs):

- `register`: prove knowledge of the deployment's issuer secret against its registered public hash; require unused record ID; commit to a typed tuple `(recordId, currency, feeAmount)` with a fresh random opening; publish only the commitment, cap, currency, and attested Cardano link. Do not constrain fee ≤ cap during registration, so an over-cap negative case can be tested.
- `proveWithinAgreedCap`: require active immutable record, matching opening of its stored commitment, `feeAmount ≤ cap`, and an unused random 32-byte challenge. Publish a success result bound to `(recordId, challenge)` and consume that challenge. The verifier generates the challenge, maintains its expiry off-chain, and accepts only a matching fresh result from the expected contract. No claim of on-chain wall-clock expiry is required.
- `revoke`: require issuer-secret authorization and permanently revoke a record. A verifier always rereads current record status. No re-registration of the same ID, mutation of cap/currency/commitment, or proof after revocation.

Proof of possession is bearer-like: someone who receives the private fee/opening can prove the predicate. It is not proof of worker identity. Cross-chain linkage is an issuer attestation; Compact does not inspect Cardano consensus or automatically validate the PDF. Revoke or supersede the linked Cardano revision in the application check even if the Midnight record was not mirrored promptly. An unavailable/stale chain on either side produces an incomplete composite result.

The [Compact standard library](https://docs.midnight.network/compact/standard-library/exports) documents `persistentCommit<T>(value, rand: Bytes<32>)`; use its actual typed encoding/runtime, not a homemade JavaScript hash claimed to match. Every witness is constrained in the circuit. Run the real local proof server, inspect generated public data for leaks, and submit a proof-bearing transaction that the network accepts. Compiling, evaluating generated JavaScript, or displaying a random “proof hash” does not count as zero-knowledge execution.

The proof server handles private inputs; run it on the operator's controlled machine, bind it locally, and keep witnesses out of logs. Do not expose a public proving API. No hidden amount, opening, receipt text, or secret may be deliberately disclosed. Public success, cap, currency, link, challenge, and timing still leak information. Many chosen-cap queries could reveal an amount, so the cap is immutable per record and the service offers no arbitrary threshold oracle.

### Feasibility gate and current documentation risk

The [release overview](https://docs.midnight.network/relnotes/overview) and [Ledger 9 upgrade guide](https://docs.midnight.network/relnotes/ledger-9) checked on 16 November 2026 describe a recent public-network upgrade. The [private-contract tutorial](https://docs.midnight.network/guides/build-a-private-smart-contract) explicitly warns that its example versions target ledger 8. Follow the [current support matrix](https://docs.midnight.network/relnotes/support-matrix), not copied tutorial dependencies.

Observed candidate matrix: Compact toolchain 0.36.0/language 0.28.0, runtime 0.21.0, Midnight.js 5.0.0, Wallet SDK 2.0.0, node 2.1.101, ledger 9.1.0.1, proof server 9.0.0, indexer 4.4.101. These are documentation observations, **not installed pins or a validated PassageProof combination**. Recheck every component and package name against the network matrix immediately before the optional spike.

Entry: P1–P5 accepted early by 6 December, reserve intact, and an additional 12 person-hours confirmed/authorized. The revised baseline has zero mandatory Midnight hours; otherwise defer it. If entered, spend at most 4 hours on compatibility and 12 total. Exit: accepted proof transaction and independent reread, negative proofs fail, no witness leakage, restart behavior tested, measured demo latency. If any gate fails by 9 December, omit Midnight. No simulated replacement; see [ROADMAP.md](ROADMAP.md).

## Phase 3 lifecycle candidates (local tests only, 30 November 2026)

`contracts/cardano/lib/lifecycle.ak` and `validators/lifecycle_{registry,document}_state.ak` are **new candidate scripts**. They add registry suspension, resume, rotation, compromise marking and terminal revocation, plus distinct issuer/governance document withdrawal branches. Their 219 checked Aiken tests exercise local transaction contexts. These scripts have **not** been applied, deployed, signed or exercised through real Preprod lifecycle receipts.

The completed Phase 2 registry/NFT remains the immutable pilot with its existing script hashes, deployment trust root and confirmed revision-2 result. Do not reinterpret Phase 2 transactions as being governed by these Phase 3 candidates. Any replacement testnet deployment needs independent artifact/hash/address derivation, a new pinned trust root, real funding and separate signing/broadcast permissions. Existing registry history cannot simply be upgraded in place.

The TypeScript `verifyLifecycleDocument` consumes synthetic/externally assembled transition records. It checks local signatures, epoch history, predecessor links, registry snapshots and signer declarations, but it does **not** itself obtain or authenticate Cardano transaction inclusion. The CLI marks every outcome `SIMULATED_LOCAL`; do not use these outputs as official or even live-chain fraud/validity conclusions. Generic exported bundles remain `UNKNOWN` without independently authenticated on-chain provenance.


The Phase 3 registry history reader derives its trust root from independently configured deployment/seed/governance parameters and the pinned lifecycle blueprint. It authenticates payment witnesses, mint or predecessor references, expected script bytes and singleton state across bounded history, and requires a consistent fresh hosted-provider tip. Missing current NFT, stale evidence or an advancing/changing tip returns UNKNOWN. This reader is not a full node or document-history verifier; the actual new registry is not yet confirmed on Preprod.


Phase 3 document history reader now links confirmed transaction bytes and actual payment witnesses to independently derived document NFT and registry history, checks referenced registry state at each action, walks bounded predecessor history, and checks current singleton and stable fresh tip. Signed synthetic fixture tests pass, but actual lifecycle deployment and document-history receipts are still pending. A local PDF match is only claimed when the PDF, metadata and opening are actually provided.
