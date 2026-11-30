# Optional Phase 6 — private agreed fee cap

Local compiled candidate with actual raw WASM proof generation; not a deployed or independently verified network contract.

Use the official Compact 0.36.1 Apple Silicon compiler (release SHA-256 in ../../evidence/p6/build-summary.json), language 0.28.0, Node 24.22.3 and runtime 0.21.0. Separate package and generated outputs keep the Cardano application unchanged.

From the repo root:

```sh
npm --prefix contracts/midnight ci --ignore-scripts
.toolchains/midnight-0.36.1/compactc contracts/midnight/fee-cap.compact contracts/midnight/generated
(cd contracts/midnight && node --test fee-cap.test.mjs)
```

The full compile produces ZKIR and actual circuit proving/verifying keys. This is not proof generation. Runtime tests execute compiled circuits against local ledger state; no transaction is created, proved, or broadcast.

Public: opaque record ID, issuer-attested Cardano commitment link, immutable agreed cap/currency, typed fee commitment, active flag, challenge-to-record mapping. Private: amount, random 32-byte opening, random issuer authorization secret. A successful registration can contain an over-cap fee; only the later predicate requires the fee within cap. All supported currency codes use two decimals. Challenge uniqueness is global within the deployed contract. Off-chain challenge issuance/expiry and fail-closed composition policy implemented and tested against reader inputs. Independent authenticated Midnight reader and live composition remain future work. A link is an issuer assertion, not a trustless cross-chain proof.

## Next acceptance gate

Current official Ledger 9 migration guide specifies Compact 0.36.1, runtime 0.21.0, Midnight.js 5.0.1, Wallet SDK 2.0.1, ledger-v9 1.0.2 and proof server 9.0.2. Only the compiler and Compact runtime have been installed/tested. The older cached compatibility page conflicts with the newer dated ledger 9 guide; verify exact network package versions before integration. Preprod provider endpoints now require a Midnight Preprod Blockfrost project token. No token or wallet configured in this spike. Docker/Podman/Colima not available; port 6300 refused connection. Mac had about 4 GiB free at final check; defer heavy Docker/VM installation rather than risk the core project. Do not use remote proving for private inputs. Before network acceptance: local proof-server version/digest validation, testnet-only wallet and approved deployment, actual proof generation/accepted transaction, independently reread expected contract record and challenge, inspect public transcript and logs, restart/timeout and expiry/replay/revocation tests. No mainnet, money or secret sharing.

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
