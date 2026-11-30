# Optional Phase 6 — private agreed fee cap

Local compiled candidate, not a deployed or proven network contract.

Use the official Compact 0.36.1 Apple Silicon compiler (release SHA-256 in ../../evidence/p6/build-summary.json), language 0.28.0, Node 24.22.3 and runtime 0.21.0. Separate package and generated outputs keep the Cardano application unchanged.

From the repo root:

```sh
npm --prefix contracts/midnight ci --ignore-scripts
.toolchains/midnight-0.36.1/compactc contracts/midnight/fee-cap.compact contracts/midnight/generated
(cd contracts/midnight && node --test fee-cap.test.mjs)
```

The full compile produces ZKIR and actual circuit proving/verifying keys. This is not proof generation. Runtime tests execute compiled circuits against local ledger state; no transaction is created, proved, or broadcast.

Public: opaque record ID, issuer-attested Cardano commitment link, immutable agreed cap/currency, typed fee commitment, active flag, challenge-to-record mapping. Private: amount, random 32-byte opening, random issuer authorization secret. A successful registration can contain an over-cap fee; only the later predicate requires the fee within cap. All supported currency codes use two decimals. Challenge uniqueness is global within the deployed contract. Off-chain challenge issuance/expiry, independent current contract read, Cardano link/revocation checks and cross-chain result composition remain future work. A link is an issuer assertion, not a trustless cross-chain proof.

## Next acceptance gate

Current official Ledger 9 migration guide specifies Compact 0.36.1, runtime 0.21.0, Midnight.js 5.0.1, Wallet SDK 2.0.1, ledger-v9 1.0.2 and proof server 9.0.2. Only the compiler and Compact runtime have been installed/tested. The older cached compatibility page conflicts with the newer dated ledger 9 guide; verify exact network package versions before integration. Preprod provider endpoints now require a Midnight Preprod Blockfrost project token. No token or wallet configured in this spike. Docker/Podman/Colima not available; port 6300 refused connection. Mac had about 4 GiB free at final check; defer heavy Docker/VM installation rather than risk the core project. Do not use remote proving for private inputs. Before network acceptance: local proof-server version/digest validation, testnet-only wallet and approved deployment, actual proof generation/accepted transaction, independently reread expected contract record and challenge, inspect public transcript and logs, restart/timeout and expiry/replay/revocation tests. No mainnet, money or secret sharing.

References (checked 30 November 2026):
- https://docs.midnight.network/relnotes/ledger-9
- https://docs.midnight.network/getting-started/installation
- https://docs.midnight.network/relnotes/network
- https://docs.midnight.network/guides/build-a-private-smart-contract
- https://github.com/midnightntwrk/compact/releases/tag/compactc-v0.36.1

No live proof claim until all required acceptance tests pass.
