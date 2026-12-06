# Optional Phase 6 — private agreed fee cap

Local compiled candidate with genuine proof-bearing Ledger 9 transactions and separate-process cryptographic verification. This is an offline ledger result, not a deployed or independently reread public-network contract.

Use the official Compact 0.36.1 Apple Silicon compiler (release SHA-256 in ../../evidence/p6/build-summary.json), language 0.28.0, Node 24.22.3 and runtime 0.21.0. Separate package and generated outputs keep the Cardano application unchanged.

From the repo root:

```sh
npm --prefix contracts/midnight ci --ignore-scripts
.toolchains/midnight-0.36.1/compactc contracts/midnight/fee-cap.compact contracts/midnight/generated
(cd contracts/midnight && node --test fee-cap.test.mjs)
(cd contracts/midnight && npm run test:offline-ledger)
```

The full compile produces ZKIR and actual circuit proving/verifying keys. This is not proof generation. Runtime tests execute compiled circuits against local ledger state; no transaction is created, proved, or broadcast.

Public: opaque record ID, issuer-attested Cardano commitment link, immutable agreed cap/currency, typed fee commitment, active flag, challenge-to-record mapping. Private: amount, random 32-byte opening, random issuer authorization secret. A successful registration can contain an over-cap fee; only the later predicate requires the fee within cap. All supported currency codes use two decimals. Challenge uniqueness is global within the deployed contract. Off-chain challenge issuance/expiry and fail-closed composition policy implemented and tested against reader inputs. Independent authenticated Midnight reader and live composition remain future work. A link is an issuer assertion, not a trustless cross-chain proof.

## Next acceptance gate

Official Ledger 9 guidance rechecked 3 December 2026 specifies Compact 0.36.1, runtime 0.21.0, Midnight.js 5.0.1, Wallet SDK 2.0.1, ledger-v9 1.0.2 and proof server 9.0.2. Those SDK versions are pinned in this isolated package. `preprod-config.mjs` remains the Preprod configuration: network ID `preprod`, a 300-second transaction TTL, local proof server `127.0.0.1:6300`, and official Blockfrost Preprod RPC/indexer endpoints. It fails closed without `BLOCKFROST_PROJECT_ID` and does not print it. Blockfrost rejected creation of a new account on 3 December because registrations are closed. The official Preprod faucet nevertheless reported submission of 5,000 tNIGHT to the dedicated Keychain-backed Preprod wallet; the receipt is not yet independently synced or confirmed.

`preview-config.mjs` is a separate credential-free fallback using the official `preview` RPC, GraphQL HTTP/WebSocket indexer and faucet endpoints. Live read-only probes returned HTTP 200 from RPC, indexer and faucet; RPC reported 13 peers and `isSyncing: false`. A distinct Preview master seed is stored in a different macOS Keychain service. `wallet-keychain.mjs` and `preview-wallet-keychain.mjs` print only public profiles and refuse to overwrite an existing wallet. `preview-wallet-connect.mjs` used Wallet SDK 2.0.1 to synchronize the shielded, unshielded and DUST sub-wallets to `isSynced=true` in 597.4 seconds with no signing or submission. The official faucet then issued 5,000 tNIGHT in receipt `00341430f8f00006e6f7d0ccc7c1b710b7c85bbc1e974a38c4447c932a54d90d25`; the SDK independently observed the exact positive balance and one unregistered NIGHT UTxO. The UniHack organizer explicitly lists free tNIGHT from Preprod or Preview and test-network-only development, so Preview is competition-eligible. Preview results must never be described as Preprod acceptance.

The installed official dependency graph currently reports 10 moderate transitive advisories; npm's proposed fixes downgrade to incompatible Midnight.js 4.x, so they were not applied. A resource-bounded Colima profile now runs the official arm64 proof-server 9.0.2 image at `127.0.0.1:6300` only, capped at 2 CPUs, 3 GiB RAM and 256 processes. `/version`, `/health` and `/ready` pass; idle container memory was 6.047 MiB and the sparse runtime used about 1.3 GiB actual disk. `npm run test:preview-dust-intent` is observation-only: it estimates the official registration fee and identifies public inputs without calling the registration method, signing callback, or submission method. The accepted estimate used one 5,000 tNIGHT input, found enough generated DUST to cover a `661713259935196` raw-unit fee, and took 717.9 seconds with 423.8 MB peak RSS and zero swaps. Before public-network acceptance: separately approved DUST-registration signing and broadcast, accepted proof and revocation transactions, independent chain reread, protected witness persistence, restart/timeout and leakage review. No mainnet, money or secret sharing.

References (checked 30 November 2026):
- https://docs.midnight.network/relnotes/ledger-9
- https://docs.midnight.network/getting-started/installation
- https://docs.midnight.network/relnotes/network
- https://docs.midnight.network/guides/build-a-private-smart-contract
- https://github.com/midnightntwrk/compact/releases/tag/compactc-v0.36.1

No live proof claim until all required acceptance tests pass.


## Native in-process WASM proving (30 November 2026)

No Docker needed for local raw proof generation. Use Node 24.22.3 and the pinned package lock. The compiler produces ZKIR v3, so use @midnightntwrk/zkir-v3 3.2.1, not zkir-v2 2.2.0. Fetch public SRS file https://srs.midnight.network/bls_midnight_2p13 to .toolchains/midnight-0.36.1/srs/bls_midnight_2p13 and verify SHA-256 d3324910969c4cc54143b8045b649e5c3a4bd5fb7b8f85fe1b770f640ce1c803 (from official wallet-sdk-prover-client 2.0.1 KeyMaterial.js). No witness data is transmitted. Run from contracts/midnight: node --test fee-cap.test.mjs challenge.test.mjs; node local-prover.mjs.

Actual WASM check and prove returned a 5413-byte raw v5 proof in 23569ms, check 8ms. Opening and issuer-secret byte sequences absent in proof; not a comprehensive leakage audit. Proof data never persisted. First attempted Ledger Proof.deserialize rejected raw v5 header because ledger expects a versioned wrapper. This is a format-boundary limitation, not an independent proof verification result. Still need SDK transaction wrapper/proof verification, live testnet acceptance, authenticated contract reader, durable protected witness store and restart/timeout test. ChallengeSession accepts only trusted reader inputs by design and reports MATCHED_AUTHENTICATED_INPUTS, not cryptographic verification. Pending challenges invalidated on restart; 120-second expiry, global on-chain nonce uniqueness, current/revoked/stale/mismatched results fail closed. Tests use synthetic inputs, not actual chain receipts. New npm audit attempt failed due to registry socket hang up; previous zero-advisory result does not cover new dependencies. See evidence/p6/build-summary.json.

## Independent offline Ledger 9 verification (3 December 2026)

`offline-roundtrip.mjs` builds versioned proof-bearing deploy, register, fee-cap and revoke transactions, applies them to a blank local Ledger 9 state, and sends only serialized public transactions to a fresh verifier process. The verifier reconstructs state, checks installed verifier keys, leaves contract/native proof, signature and limit checks enabled, rejects a tampered versioned proof, rejects replay before and after revocation, and confirms the terminal inactive record. Balancing alone is disabled because this harness has no wallet/DUST inputs.

The reported 45-second timeout came from the old tamper-search loop repeatedly calling `wellFormed` for thousands of byte positions, not from a single proof verification. The replacement mutates the proof header directly, requires canonical rejection, then verifies the untouched proof once. Acceptance run: 69.40s total, register/prove/revoke generation 24.297s/22.314s/20.626s, separate verifier process 320ms, strict verifier 157ms, 467,697,664-byte maximum RSS and zero swaps. The independent timeout is now 15 seconds. Negative circuit checks cover incorrect record/public input, wrong opening, wrong amount, above-cap amount, replay and revoked proof. Exact reproduction and limitations are in `evidence/p6/independent-ledger-verification.json`.

This completes genuine local independent cryptographic verification only. Full Phase 6 acceptance still requires separately authorized Preprod signing/broadcast, accepted proof and revoke transactions, an authenticated current-state reader and an independent public-chain reread.

## Preview public-testnet fallback (3 December 2026)

Run `npm run test:preview-readiness` for credential-free read-only endpoint probes. `node preview-wallet-keychain.mjs init` creates the dedicated Keychain seed once; `status` re-derives its public `mn_addr_preview1...` address. The Preprod wallet uses a different Keychain service and is unchanged.

Preview is an eligible public test network and uses the same Ledger 9 SDK set, but it is early-stage and was relaunched on 7 November 2026 with its old contracts, balances and transaction history removed. It is suitable for an additional public proof run if separately approved. It does not close the Preprod gate and must be labeled Preview in evidence, UI and submission materials. Sanitized readiness evidence is in `evidence/p6/public-network-readiness-2026-12-03.json`; proof-server and full wallet-sync evidence is in `evidence/p6/preview-wallet-sync-2026-12-03.json`.

### Network-pinned challenge policy

The default challenge session remains Midnight Preprod. A separately constructed `new ChallengeSession(Date.now, { midnightNetwork: "preview" })` pins Midnight Preview while the linked Cardano reader remains pinned to Cardano Preprod. A challenge cannot be satisfied with evidence from a different network, even when the record, link and nonce match. Mainnet and unspecified aliases are rejected at construction. This is a local policy gate for independently authenticated reader results, not proof of a public deployment or a substitute for the authenticated chain reader.

### Resumable read-only Preview wallet synchronization

Use `npm run sync:preview-resume -- --checkpoint-only` to collect a bounded partial checkpoint, then `npm run sync:preview-resume` to restore it and continue to fresh live synchronization. These commands never build, sign or broadcast transactions. Checkpoints are periodically saved to the ignored, owner-only local directory as AES-256-GCM authenticated ciphertext, with a domain-separated HKDF key derived from the existing dedicated Preview Keychain seed. The envelope validates network, SDK version, wallet fingerprint and age; wrong-key, stale and corrupt data are rejected. Do not upload this cache or run concurrent wallet processes. Full synchronization and live exact-input/receiver checks remain necessary after restoration. The unsigned builder can load the same checkpoint but cannot treat it as confirmation. A Preview provider outage can still prevent fresh acceptance. The local cache does not prove chain finality.

## Current Preview acceptance status (3 December 2026)

The dedicated Preview wallet has already completed DUST registration, independently observed with a registered 5,000 tNIGHT output and positive DUST. Do not repeat registration. The previously prepared unsigned deployment expired; the execution tool blocked the public deployment action, and no public deployment is confirmed. Fresh official finalized RPC observation at height 383492 reports CONTRACT_NOT_PRESENT for the earlier candidate address.

The read-only state reader now checks the complete operation-name set, all three compiled verifier keys, exact issuer authority, and the constructor's immutable maintenance configuration (empty committee, threshold 1, counter 0). Extra operations or altered maintenance configuration are rejected. Local synthetic tests do not constitute a public contract read. The reader reports proofTransactionConfirmed=false and cannot establish a confirmed proof transaction from state alone.

The remaining public-network acceptance gate is actual deployment followed by confirmed registration, fresh fee-cap proof, revocation and independently authenticated state/transaction evidence. No public testnet proof, real-world cross-chain trustless proof, or completion of this gate is claimed. The Cardano R6 submission candidate is separate and unchanged.
