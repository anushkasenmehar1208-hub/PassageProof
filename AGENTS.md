# PassageProof agent instructions

## Scope and current gate

This repository is Team Lunafy's UniHack 2026 project, due 15 December 2026. Two students must be able to build and explain it. Read [PROJECT_STATUS.md](PROJECT_STATUS.md) first on every resumed coding task, then the relevant owning specifications and [docs/DECISIONS.md](docs/DECISIONS.md).

Follow the current authorization in PROJECT_STATUS.md. The owner authorized immediate local P1.1 and P1.2 work on 18 November 2026 (Asia/Colombo). Progress follows verified acceptance and authorization. Record test and secret-scan evidence before reporting completion. P2 and later work require applicable authorization. The organizer schedule still governs competition eligibility, and actual blockchain transactions, production changes and publication require specific authorization.

P0.1 is an authorized documentation-only remediation, not phase advancement. Follow its amended normative rules and finding-to-test mapping in TESTING.md. Design resolution does not mean a security control passed runtime tests. Core delivery is local CLI/browser verification and narrow analysis; private multiuser services remain deferred even though their API/schema specifications are retained. Do not scaffold deferred dependencies or silently enable their routes.

User instructions take precedence over this file. If the user changes scope, preserve their correction and update the affected design/ADR/status. Do not infer a new goal from an old date or the mere presence of planned directories.

## Resume procedure

1. Confirm working directory and inspect current files/Git status. The initial workspace was empty and not a Git repository; later work may change that. Never assume another clone or old deployment is the intended checkout.
2. Read the current phase, approvals, completed evidence, blockers, and exact next task in PROJECT_STATUS.md. Do not restart finished work or mark planned work done.
3. Read owning docs for the task: BLOCKCHAIN for signed bytes/validators; SECURITY for trust/access/keys; DATABASE/API for persistence/routes; AI_SYSTEM for analysis; ROADMAP/TESTING for acceptance.
4. Verify relevant current official APIs/toolchain compatibility before using them. Prefer installed code/type definitions and official sources. Never invent SDK methods, government integrations, proof formats, or transaction IDs.
5. Implement the smallest independently testable approved task. Respect the two-developer budget and optional-feature cutoff. No proactive subagent delegation is required by this file.
6. Run the checks appropriate to that task, retain sanitized actual evidence, and update status/ADRs/docs. State untested limitations explicitly.

## Nonnegotiable product and engineering rules

- Cryptographic verification is not legal authenticity. Never equate an issuer key, an agency lookup, a blockchain transaction, or a model response with official job/employer/visa approval.
- AI is advisory and evidence-backed. No definitive fraud verdict, invented evidence, safety score, or unsupported legal fee threshold.
- Use only synthetic data and test networks. No mainnet endpoints, real worker documents, purchases, payments, or seed phrases in app flows.
- Keep PDFs, raw hashes, names, passport/NIC data, salary/fee text, metadata and commitment openings off public chains and public logs. Public commitments still leak relationships/timing; do not promise anonymity.
- Preserve exact signature bytes, domain separation, authenticated mint provenance, state-token identity, unique successor rules, authorized keys, historical key checks and current revocation/freshness. Changes require versioned vectors and an ADR.
- Registry policy/script/address alone is not government authority. Pin trust roots independently of a supplied bundle. A fake token at a real script address is not valid state.
- Never use the database/API's `verified` field as independent cryptographic evidence. The CLI must work without the PassageProof backend; hosted provider trust remains disclosed.
- Separate local document signing, issuer wallet signing and governance signing. No signing private keys in the app/worker/database/repository. Scan commits and evidence for secrets.
- Midnight is optional and must use actual Compact circuits, a real proof server and accepted proof-bearing testnet transactions. Test doubles, hash strings, timers and JavaScript simulation cannot stand in for proofs or current chain state.
- Unknown, stale, partial, failed, superseded, compromised and revoked are distinct states. Do not collapse them into a green success. Wallet signing/submission is not confirmation.
- Unsupported formats/languages/OCR produce manual-review status. Model output is untrusted input; the model has no tools or signing authority.
- Keep modules small; no speculative microservices, bridges, token economics or production identity platform. Core Cardano functionality precedes optional enhancements.

## Changes and evidence

PROJECT_STATUS.md is the single source of truth for progress, next task and approvals. README is an entry point; ROADMAP is a plan; DECISIONS records why. When behavior changes, update the owning specification and any affected ADR, then status. Do not scatter competing completion checklists through unrelated documents.

A task is complete only after its acceptance tests pass in the required environment. Record exact command, environment, tool versions, source revision/hash, pass/fail result, evidence location and gaps. Distinguish documentation checks, local tests, emulator tests, real testnet receipts and real proof runs. Do not report tests as passed if they were skipped, failed to start, or only examined by reading code.

Use contract negative/property tests for adversarial behavior, shared byte vectors for interoperability, and fresh-chain verification for lifecycle claims. Run meaningful tests for changed behavior; do not add redundant tests merely to increase counts. Do not run unrelated expensive suites repeatedly after unchanged checks already pass.

Use the pinned versions and exercised commands recorded in PROJECT_STATUS.md and README.md. Keep setup evidence and secrets separate. Public GitHub publication and submission must be authorized at that stage and supported by visible evidence. A draft/prepared submission is not submitted.

## Handoff at every stopping point

Update PROJECT_STATUS.md with: current phase/task; exact completed/tested work and evidence; modified files/source revision; unresolved failures/risks; commands that actually worked; environment prerequisites without secrets; next independently testable task; any user approval still needed. Add ADR/change-log entries for material choices. Never claim future planned features in the final response as delivered functionality.
