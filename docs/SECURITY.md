# Security and privacy design

This is a threat model and test plan, not a security certification. Only synthetic data and testnet funds are in scope. Current evidence is tracked in [PROJECT_STATUS.md](../PROJECT_STATUS.md).

P0.1 narrows the mandatory demo to operator-run local tools plus a read-only browser viewer. Hosted private cases, accounts, grants, durable analysis jobs and their database are deferred. Local storage controls remain mandatory; web-session/case controls become activation gates if that deferred surface is separately authorized. Deferral does not permit an unprotected upload or signing endpoint.

## Assets, actors, and boundaries

Protect document bytes, private metadata, commitment openings, extracted text, worker/counselor access, signing/governance keys, session tokens, provider credentials, and the correctness of verification results. Public keys and signatures are not secrets, but their graph can reveal activity.

Assume a malicious recruiter, malicious issuer, hostile uploaded PDF, stolen web session, compromised application/database, dishonest or unavailable chain-data provider, observer of public testnets, and compromised signing key. Protect against application mistakes as well as deliberate attacks. The browser/OS, governance operator, issuer key custody, and chosen chain access remain explicit trust boundaries. An issuer can sign a false document; cryptography cannot fix that.

| Threat | Control | Required evidence / residual risk |
| --- | --- | --- |
| Counterfeit issuer key or registry UTxO | Pinned deployment, authenticated singleton token lineage, separate identity review | Fake root/address/datum tests; governance remains a trusted authority |
| First mint bypasses spending rules | Mint policy validates full initial state, signature, and current registry | Bad initial datum/key/version/address/mint tests |
| Unauthorized revision or replay | Current registry reference, wallet signer, Ed25519 signature, predecessor digest, monotonic revision, domain/network binding | Wrong key, stale state, cross-document/network replay tests |
| Forged current status or hidden newer revision | Independent verifier queries canonical asset state/history, timestamps and stale status | DB tamper/provider mismatch tests; hosted providers are not trustless proofs |
| Key theft | Separate keys; issuer withdrawal requires Active/safe registry, governance withdrawal remains available; fresh-key rotation and unsafe epoch marker | Revocation-branch and recovery tests; governance compromise remains severe |
| Token theft, double satisfaction, deposit drain | Exactly one state input/output, preserved token/address/ADA, authenticated mint, no burn | Negative Aiken contexts and transaction evaluation |
| Guessing a private value from a public hash | Random 32-byte opening per revision; no raw hashes or private metadata on chain | Capture/inspect complete datum, redeemer, metadata, logs |
| Cross-case data access | Server-side object grants on every operation; deny by default | Two-account IDOR tests, job/export/download/grant tests |
| Hostile PDF, zip bomb, parser exploit, SSRF | Type/size/page limits, isolated parser, resource timeout, no network/filesystem access to secrets | Malformed/active-content/timeout tests; parser dependency risk remains |
| Prompt injection or invented evidence | No model tools/credentials; treat text as data; strict output schema and exact citation checks | Injection and nonexistent-span evaluations; model uncertainty remains |
| Data exfiltration through logs, URLs, cache, UI | Redaction, no body logging, private no-store responses, CSP, safe text rendering | Capture requests/logs/bundles; no sensitive fixtures in public repo |
| Transaction substitution | Local signer checks header; wallet intent display; exact body hash revalidation | Altered output/change/fee/network/signers rejected |
| Premature signed-transaction disclosure | Keep complete signed CBOR in the owner vault until separate broadcast approval; use local evaluators on signed bytes and send only unsigned equivalents to hosted evaluation RPCs | Inspect outbound RPC method and payload; a third party with complete signed bytes can submit them |
| Provider failure or rollback | Confirmation depth, recorded chain checkpoint, reorg reconciliation, unknown status | Timeout, inclusion removal, stale-tip tests |
| Midnight witness leakage or cosmetic proof | Local real prover; constrained witnesses; public transcript inspection; accepted transaction | Real positive and negative proofs; no simulator evidence accepted |

## Identity and authority policy

A signed Cardano transaction is transferable: anyone holding its complete CBOR can submit it. Before separate broadcast approval, evaluation through a hosted provider must use the exact unsigned equivalent; local evaluators may inspect signed bytes. Keep the actual signed envelope in the protected vault, and record any signed-byte egress as an explicit risk. A hosted `evaluateTransaction` call is not a ledger submission, but a provider receiving signed bytes could retain or disclose them. The 27 November revision-2 signed evaluation did send signed CBOR to Koios Ogmios; its status and the separate approval gate are recorded in PROJECT_STATUS.md.

Registry status describes PassageProof authorization, never official licensing. Every synthetic issuer displays “Demo issuer — no official identity verification.” Off-chain evidence review cannot automatically change that into a government endorsement.

For future non-demo enrollment: verify an organization's identifier from an authoritative source; bind a representative through an independently obtained channel and documented mandate; verify control of both signing keys; record reviewer, source, scope, timestamp, expiry, and artifacts. A registry administrator signs the enrollment transaction after this process. A second human review is desirable for production but is not an implemented control. Lack of official integration means employer/job/visa authenticity stays unknown.

The system must display a valid historical signature alongside current suspension or compromise. Never erase past keys or evidence to make a revoked issuer appear never to have existed. A key marked compromised cannot establish trustworthy intent for affected epochs, even if the underlying signature remains valid. See [BLOCKCHAIN.md](BLOCKCHAIN.md) for precise lifecycle rules.

Issuer document revocation requires the authorized current wallet, an Active registry and an unflagged current epoch. Governance revocation remains possible with a suspended/revoked registry or compromised epoch. Both are terminal withdrawals preserving the signed content. Issuer withdrawal deliberately remains wallet-only: theft of that wallet can revoke before confirmed suspension. Tests must demonstrate containment after suspension, not claim retroactive protection. See [revocation tests](TESTING.md#revocation-and-recovery-acceptance).

## Key custody

- Generate a standard document Ed25519 key locally using a vetted runtime/library. Keep the encrypted private key outside the workspace and backups destined for Git. No custom curve math or deriving a document key from a wallet seed.
- Enforce the [Ed25519 profile](BLOCKCHAIN.md#ed25519-verification-profile) for enrollment and document signatures. Invalid scalar/point/key encodings, small-order points and exceptions must never become success; P1.1 must measure Node/Aiken agreement before v1 freezes.
- Issuer and governance Cardano wallets are separate testnet-only wallets. Use wallet signing; never request or store seed phrases in a form or backend.
- Local signing tools show file digest, document identity, revision, predecessor, deployment/network, and commitment before producing a signature. They verify data against the pinned protocol. Importing a signature into the UI does not import the private key.
- Keep the governance key away from the public server and routine worker. The demo has one governance key, not a claimed multisig or HSM setup. Record this centralized recovery risk in the pitch.
- Runtime API/encryption secrets use an OS secret store or protected environment configuration. They must not be prefixed for browser exposure. Gitignored examples contain names and empty placeholders only.
- Encrypt private case blobs and sensitive database payloads with a standard authenticated-encryption implementation, proposed AES-256-GCM with fresh 96-bit random nonce per encryption, authenticated object ID/type/schema as additional data, and a separately held master key. Store nonce, key ID, ciphertext, and tag. Never invent a cipher. Server-side encryption protects storage/backups, not an actively compromised server; do not claim end-to-end encryption.
- Export bundles only on an explicit user action. Openings are disclosure secrets: losing an opening prevents opening the commitment; publishing it enables matching guesses if the other private inputs are known. Do not promise cryptographic deletion of data already exported or put on a public ledger.

## Application access control

### Mandatory local-file boundary

Core tools require no private database or durable queue. Original synthetic PDFs are explicitly selected local files; computation uses bounded memory/isolated temporary files. Persist only on explicit save/export. App-managed private artifacts use AES-256-GCM, an operator-owned directory (POSIX mode 0700, files 0600 or equivalent tested ACL), and a separate key in the OS secret store/protected configuration. Fail closed without that key. Bind case/run ID plus object ID/type/schema as authenticated data. Never deduplicate private ciphertext across cases/runs or place it in the repo/served web tree.

A deliberate portable plaintext bundle/report export is a disclosure action: label sensitive contents, require an explicit destination, create it owner-only and never auto-upload/serve it. Recipient copies cannot be revoked. App-managed saved artifacts expire after seven days; purge at tool startup and after each run, refusing access to expired artifacts. No background deletion is promised while tools are stopped. Explicit user exports are outside automatic retention. Remove temporary plaintext on success/failure and sweep orphaned temporary files on startup. Automatic private backups are deferred; explicit operator exports are the recovery path. Opening loss still prevents verification.

The browser uses explicit file selection and must not persist private inputs in localStorage, IndexedDB, service-worker caches, URLs or telemetry. Core has no private upload/login/mutation HTTP endpoints. A minimal wallet bridge handles public transaction bytes only, with a fixed origin, unexpected-message/body rejection and wallet approval; loopback alone is not authorization. Parser isolation requires tested OS-enforced restrictions, not just a child process.

### Deferred private service

This section governs the deferred private service and must pass before any such routes are enabled. Accounts are pre-provisioned synthetic roles. An operator CLI issues random 256-bit, single-use login tokens with a 15-minute lifetime; store only their hashes. Tokens are pasted into a form, never a URL. No public role selection or self-registration.

**Session exchange is exempt from prior authentication only, never from origin or CSRF protections.** The login form establishes an opaque short-lived pre-session cookie and a separate CSRF token bound to it. Require that token in a custom header and an exact configured Origin (scheme/host/port) on `POST /sessions`; reject absent/null/untrusted origins and cross-site Fetch Metadata where supplied. Never derive the allowlist from untrusted Host/forwarded headers. SameSite is defense in depth. Use a vetted CSRF mechanism; [OWASP guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) covers login CSRF.

Session exchange accepts only `application/json` with absent charset or `charset=utf-8`; reject form, multipart, text/plain and alternate encodings. Strictly parse the bounded body. CORS permits no cross-origin credentialed access: no Origin reflection, wildcard/subdomain allowlists or unauthorized preflights. Origin/content-type checks do not replace the CSRF token.

Atomically consume the login token, invalidate the pre-session and any presented prior session, and generate a fresh session ID **and CSRF token**. Never promote the pre-session ID or accept a caller-chosen ID. Concurrent exchanges yield one success. Cookies are host-only, HttpOnly, Secure under HTTPS and SameSite=Lax. Rotate on privilege changes; revoke on logout. Subsequent mutations require session, exact-origin and bound CSRF checks. Local HTTP development is explicitly separate from hosted configuration.

Worker local verification needs no account and sends no PDF/opening to a server. Saved private cases require a session. Case owner can grant read-only access to an existing demo counselor identity until an expiry; every object access resolves the current grant. An issuer role grants access only to that issuer's operations, not all worker cases. An admin role does not imply routine access to private documents. Governance and issuer wallet checks remain separate from HTTP sessions.

Endpoints validate origin, authentication, authorization, request schema, payload size, and rate budget at entry. All background jobs recheck access/deletion state before producing a downloadable result. UUIDs are identifiers, never access-control secrets. Downloads/exports use authenticated, no-store responses rather than public storage URLs. Revoking an application grant cannot retract a copy someone already downloaded.

Public document identity grants no private access. Two owners may import the same document independently; artifacts, reviews, caches and deletion remain case-scoped. Never return another case's report or attach its private rows to satisfy a global uniqueness conflict. Cache lookup rechecks authorization; deletion purges only that case's cache and private associations.

## Untrusted file and model handling

Accept text PDFs only, at most 10 MiB and 20 pages; check actual bytes/type and parser results, not filename extension. Reject password-encrypted PDFs, embedded attachments, active content, and unsupported/corrupt formats for the MVP. Parsing runs in an isolated worker subprocess/container with bounded CPU, memory, output, and time; no network, wallet, environment secrets, or general filesystem access. Never fetch URLs embedded in a PDF. Do not render uploaded PDFs in a privileged same-origin frame; prefer extracted text or sandboxed raster previews.

The [OWASP upload guidance](https://owasp.org/www-community/vulnerabilities/Unrestricted_File_Upload) supports treating both file content and metadata as attack surfaces. Our limits and isolation are project decisions, to verify with adversarial fixtures.

Model calls are advisory and read-only. No tools, browsing, shell, database writes, or transaction authority. Do not copy document instructions into a system prompt. Strictly validate all outputs, reject unsupported claims, render them as text, and retain source evidence. Model prompts alone are not a security boundary. See [AI_SYSTEM.md](AI_SYSTEM.md) and [OWASP prompt-injection guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).

## Retention and logging

Core local retention follows the local-file boundary above. If the deferred service is enabled: private cases/artifacts expire after 7 days or earlier deletion; parser temporary files are removed immediately; sessions expire after 8 hours absolute/30 minutes idle; minimal redacted logs retain 30 days and encrypted backups at most 7 days. These are application choices, not legal retention advice. Backup/restore acceptance is required before that service can claim persistence.

Audit records include actor ID, action, object opaque ID, result, time, and public transaction reference. Exclude document body, original filenames, raw hashes, openings, signatures of login challenges, access tokens, and model prompts/results. A local append-only audit table is not claimed tamper-proof against a database administrator. Store chain facts independently for reconstruction.

Deletion immediately disables access and new jobs, cancels outstanding jobs, removes private artifacts and derived report payloads, and records a minimal deletion marker. Reconciliation must not recreate private material from stale jobs. Backup retention means recovery copies may survive for up to 7 days; document that limit. Public chain data and voluntarily published synthetic fixtures cannot be removed.

## Incident and release gates

On suspected compromise of either issuer key: stop issuing, submit governance suspension/compromise marker, verify confirmation, retire both keys of affected epochs, generate a new document key and testnet wallet, check authenticated key history, rotate, test, then resume. On-chain inequality prevents retaining either current key. The governance tool and verifier apply the [bounded history rules](BLOCKCHAIN.md#fresh-key-recovery-and-bounded-history) against older reused keys; missing/stale history blocks signing. Manual governance bypass remains a trust risk, not an on-chain protection. Pending suspension is not effective yet; review transactions ordered before it.

On application compromise: disable writes, revoke sessions/API credentials, preserve redacted evidence, restore validated binaries/backups, reconcile chain, and retest access boundaries. On governance compromise: stop relying on that deployment and communicate a new trust root explicitly; the old ledger cannot be rewritten. No real-user rollout occurs within this project.

Before core release: negative contract suite, independent verification, local storage/access/purge tests, private-data transaction/log inspection, dependency and secret scan, no production endpoints, and truthful UI wording must pass. If the private service is enabled, also require cross-user API/login-CSRF/cache-isolation tests and deletion/restore tests. Deferred features must be absent/disabled, never reported as passed. There is no claim of security certification, regulatory approval, or production readiness.

## Phase 3 local boundary and audit note (30 November 2026)

The Phase 3 candidate is locally tested only. The current Preprod registry/document NFTs still use the immutable Phase 2 pilot scripts. The new simulated `VALID`, `REVOKED`, and `COMPROMISED` statuses are **not** authenticated testnet lifecycle outcomes. Do not display a green trust verdict based only on the local simulation or a self-contained portable bundle. Trust roots and historical transaction signers must be independently pinned and checked against the ledger.

Portable bundle `integritySha256` is an **unkeyed checksum, not authentication**. A recipient can calculate it again after modifying the contents. The portable inspection API returns `UNKNOWN` without independently authenticated chain provenance even when its internal cryptographic checks agree; inconsistent signatures or altered content can yield `INVALID`. The Phase 2 live verifier remains the authenticated source for its original pilot. A future Phase 3 live verifier must bind portable data to real chain outputs, provenance, confirmations and current registry/key status.

The local `LocalCaseVault` uses AES-256-GCM with per-object random nonce, case/object/type AAD, owner-only files, and 7-day expiry checks; tests cover wrong tags, cross-case substitution, missing master keys, invalid paths, symlinks and purging. The 0600 file key provider is a synthetic-development configuration, development-only; the dedicated macOS Keychain helper and provider now support AES-GCM operations with the key kept in Swift (tested with an isolated synthetic account, production key not provisioned). Exported plaintext PDF/opening bundles intentionally disclose private material and cannot be revoked from recipients. In-memory bytes may survive process crashes; file deletion is not secure physical overwrite. PDF active-content rejection is a heuristic input filter, not an OS sandbox or complete PDF parser. These boundaries block claims of production security.

Live replacement-script deployment, key rotation, suspension/compromise and both revocation branches require fresh governance/payment signing and explicit separate broadcast authorizations. None occurred during the local Phase 3 work.


Phase 3 envelope schema 2 additionally authenticates the key identifier, creation timestamp and fixed seven-day expiry using AES-GCM associated data. A maliciously extended expiry and case directory aliases are rejected by regression tests. The earlier experimental schema-1 local case format is unsupported by this candidate; no migration or recovery of old experimental cases is claimed. The Phase 2 synthetic vault uses its separate existing format and is unchanged.


Payment witness assembly must retain the original body and all non-payment CBOR witness fields byte-for-byte, not merely match decoded values. The Phase 3 bootstrap's first submission returned HTTP 400 after SDK witness re-encoding changed the original redeemer-map and script-set tagging. Exact provider cause is unconfirmed. The tested raw attachment helper rejects incorrect signatures, repeated/unexpected signers, and already signed input. A corrected envelope with the same body still requires distinct exact-envelope broadcast approval and one-attempt guard; a failed or ambiguous attempt is never automatically retried.


Local public intent journal records bounded public transaction identifiers, input references, expiry and checkpoints only; no PDF, private openings, payloads or signed transaction bytes. It requires caller-authenticated observations for actual live status. Three-block depth and freshness are necessary for confirmation; rollback demotes to unknown. Atomic owner-file writes use exclusive temporary files and reject multiply-linked or unsafe targets. A stale journal lock fails closed; deliberate operator recovery and authenticated live adapter integration remain required.


The Keychain integration test compiles a separate test helper, provisions only a synthetic account, exercises encryption, authentication, restart and expiry through LocalCaseVault, then removes that account. The actual master key is not exported or provisioned by this test. The read-only journal adapter requires exact envelope identity and current output confirmation; missing or changed provider evidence demotes confirmation. No automatic submission or retry is implemented.


Phase 5 local viewer: browser sends only fixed public P2 revision number to the loopback read-only verifier. Private file/proof stays in the browser, distinct from public chain confirmation. Freshness bounded by provider tip, no persistent browser cache of private content, no private mutation/upload endpoint. Tested altered PDF, wrong revision, invalid routes and stale/outage responses. Explicit private pilot disclosure export is owner-only outside repo; browser evidence downloads are deliberate plaintext exports with no guaranteed OS ACL or recall. Browser memory cannot guarantee zeroization of all copies. P3 new lifecycle not live accepted.
