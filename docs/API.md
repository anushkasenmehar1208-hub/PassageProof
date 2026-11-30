# Proposed application API

These are **PassageProof endpoints to implement**, not existing Cardano, SLBFE, Midnight, or model-provider APIs. Private-service routes below remain deferred. The local Phase 5 viewer exposes only fixed public read-only pilot routes as documented below. SDK and external-provider method names must be verified against pinned official documentation when adapters are implemented. Registry bootstrap/rotation/compromise operations use the local governance CLI in the MVP, not a remotely exposed admin signing endpoint.

P0.1 scope: these HTTP endpoints are a **deferred service contract**, not mandatory P3 work. Core uses local issuer/governance/analysis CLIs and a browser viewer with explicit local file selection; no private upload, login or mutation routes are enabled. Public read routes are optional conveniences. Preserve the rules below as activation gates before introducing any service endpoints; do not implement an insecure subset to save time. CLI transaction intents use the same action validation without HTTP accounts.

## Shared contract

Prefix `/api/v1`. JSON follows the [canonical input profile](BLOCKCHAIN.md#canonical-input-profile): strict UTF-8/duplicate-key/schema validation, lowercase fixed-length hex, bounded ASCII decimal strings converted directly to bigint, and UTC timestamps exactly `YYYY-MM-DDTHH:mm:ss.sssZ`. IDs are opaque identifiers, not authorization. Binary PDF routes alone accept bounded multipart uploads; no arbitrary URL imports. Their explicit content-type exception does not apply to session exchange.

Success: `{data, requestId}`. Async acceptance: HTTP 202 with `{data:{id,state,statusUrl},requestId}`. Error: `{error:{code,message,retryable},requestId}`. Never include a stack trace, provider credential, document content, opening, or unfiltered model output in an error. Protected responses use `Cache-Control: no-store`; no private values enter URL query parameters or telemetry.

All mutations require exact-origin and CSRF checks. Session exchange is exempt **only from prior authentication** and uses the pre-session-bound CSRF token; other mutations require a valid session and its bound token. Follow [login protection and rotation](SECURITY.md#deferred-private-service): reject missing/null/untrusted Origin, require JSON for session exchange, deny cross-origin credentialed CORS/preflights, invalidate pre-session/prior session, and issue new session/CSRF values atomically. Do not rely only on SameSite cookies. Object checks happen after authentication on every access. Issuer role is scoped to the registry; wallet authorization still applies on-chain. `Idempotency-Key` is required for case creation, comparison jobs and anchor intent creation/submission; same actor+route+key+body returns the same resource, different body returns 409. Retain transaction deduplication for the intent lifetime.

## Session and private case endpoints

| Method and path | Access | Request | Response / behavior |
| --- | --- | --- | --- |
| `POST /sessions` | Login token + pre-session cookie + bound CSRF header + exact Origin | `{loginToken}`; JSON only, at most 4096 UTF-8 bytes | Atomic exchange; destroy pre-session/prior session; fresh session and CSRF token; no-store safe user/role DTO |
| `DELETE /sessions/current` | Session | No body | Revoke session and clear cookie; idempotent |
| `GET /session` | Session | None | Safe current principal; no token hashes |
| `POST /cases` | Worker/counselor/issuer | `{retentionDays:1..7}` | 201 private case owned by requester |
| `GET /cases/:caseId` | Owner/current viewer grant | None | Case DTO, available document IDs, limits and expiry |
| `DELETE /cases/:caseId` | Owner | None | 202; access disabled immediately, purge queued |
| `POST /cases/:caseId/grants` | Owner | `{userId,access:"viewer",expiresAt}` | Existing demo user only; expiry ≤ case expiry; audit grant |
| `DELETE /cases/:caseId/grants/:userId` | Owner | None | Revoke grant immediately |
| `POST /cases/:caseId/documents` | Owner | Multipart `{file,documentType}` | 201 quarantined immutable source artifact/document/version IDs; 10 MiB hard limit |
| `GET /cases/:caseId/documents/:documentId/versions/:versionId/file` | Owner/viewer | None | Authenticated download, no-store; strict ownership relationship |
| `POST /cases/:caseId/bundles/import` | Owner | Bounded private bundle + matching version ID | Validate schema and attachment; importing does not mark it verified |
| `POST /cases/:caseId/bundles/export` | Owner/viewer | `{versionId}` | Explicit private export; document is separate; do not log response |
| `POST /cases/:caseId/comparisons` | Owner | `{beforeVersionId,afterVersionId}` | 202 with comparison/job ID; both sources must belong to case |
| `GET /cases/:caseId/comparisons/:comparisonId` | Owner/viewer | None | State + validated report if ready; explicit partial/model-unavailable flags |
| `POST /cases/:caseId/comparisons/:comparisonId/reviews` | Owner | `{findingId,decision,note}` | Append human review; preserve original finding |
| `GET /jobs/:jobId` | Owner or relevant grant | None | Bounded state/progress/error code; no internal paths or payload secrets |

Guest verification operates locally in the browser from a file and bundle. There is intentionally no public endpoint that requires uploading a worker's PDF/opening just to check its hash/signature. Saved case import is an explicit separate action. QR navigation prompts for appropriate access or local verification; it does not reveal case contents to anyone scanning the code.

If the deferred service is enabled, the same public asset may be imported into multiple cases with independent private records. Imports must not disclose another case's existence, return its IDs, or require its deletion. Comparison/cache reads resolve the authorized case first; possession of public policy/name is not access. Deleting one case cannot delete another case's independent import or its report.

## Public read endpoints

| Method and path | Request | Response and limitations |
| --- | --- | --- |
| `GET /deployments/:deploymentId` | Known configured deployment | Public manifest and provenance; client must still use a pinned trusted root |
| `GET /issuers/:issuerId` | Public demo issuer ID | Safe identity-evidence summary, registry asset, current observation and scope labels |
| `GET /chain/documents/:policyId/:assetName` | Validated public asset | Public lineage/current-state DTO, observation source/time/block/depth, unknown/stale flags |
| `GET /chain/transactions/:txId` | Configured-deployment transaction | Bounded public transaction DTO with input/reference/output data required by verifier |
| `GET /health` | None | Minimal readiness/degraded state; no secret configuration or private data |

These read endpoints are conveniences. The independent CLI must be able to bypass them and use a documented chain provider/node. No public endpoint lists private cases, users, filenames, document hashes, AI findings, or source evidence. Public chain responses are rate limited and bounded; deployment restrictions prevent an arbitrary proxy service.

## Issuer transaction endpoints

No endpoint accepts a seed phrase, signing key, or arbitrary transaction for relaying. The local signer and wallet remain external to the web server.

| Method and path | Request | Response / gate |
| --- | --- | --- |
| `POST /anchor-intents` | `{action, deploymentId, issuerId, documentAsset?, commitment?, expectedStateRef?, walletAddress}` where action is issue, revise, or revoke | 201 public draft intent; select/reserve an actual wallet seed for issue, pin registry/state refs, derive policy/name and unsigned header to be locally checked/signed |
| `POST /anchor-intents/:intentId/prepare` | `{headerDigest?,documentSignature?}` | Verify signed public header against plan/current key; evaluate/build unsigned transaction; return CBOR, body hash, decoded summary, expiry, fee/collateral estimates |
| `POST /anchor-intents/:intentId/submit` | `{signedTransactionCbor}` | Verify exact planned body/network/actions, valid witnesses, limits and unexpired state; submit once; 202 `{txId,state:"submitted"}` or `unknown` on uncertain transport |
| `GET /anchor-intents/:intentId` | None | Actor/issuer-scoped state, known transaction ID, confirmation checkpoint, error code |
| `DELETE /anchor-intents/:intentId` | None | Cancel only an unsubmitted plan and release reservations; cannot undo a submitted transaction |

Action-specific validation:

- Issue requires a 32-byte commitment, no existing document asset, a real seed UTxO from the supplied issuer wallet, and revision 1. Derived header is fixed before signing. The local signer verifies the returned mint policy/name from the trusted template/seed; the UI cannot choose arbitrary policy IDs.
- Revise requires exact document asset, current expected UTxO, and a new commitment. Server derives revision +1 and previous header digest, never accepts arbitrary counters from a client.
- Issuer revoke requires exact asset/current state, authenticated Active registry, current epoch not marked compromised, and the authorized current issuer transaction signer; no document signature/new commitment. Governance revocation uses the CLI and remains available with a suspended/revoked registry or compromised epoch. Both preserve existing fields except terminal status and preserve token/deposit with zero mint/burn. Mirror the validator branches, never authorize withdrawal from an HTTP role alone.
- Before `prepare`, reread state/registry and fail with 409 if stale. After wallet signature, reject any body mismatch. Coin selection and provider operations may not silently alter a signed plan.
- An optional case/version association is made through an owner-authorized private operation, not by leaking private IDs onto chain. A public transaction intent can be completed without uploading a PDF.

Registration and lifecycle CLI functions must use the same codecs/builders/verifier and record public receipts. They do not bypass Aiken checks. Mutation HTTP handlers never invoke governance signing.

## Verification result DTO

This is generated by the shared verifier locally or from public chain data, not a single authoritative server verdict:

```json
{
  "schemaVersion": "1",
  "fileMatch": "match | mismatch | unavailable",
  "signature": "valid | invalid | unavailable",
  "authorizationAtAnchor": "authorized | unauthorized | unanchored | unknown",
  "revisionState": "latest_confirmed | superseded | pending | unknown",
  "documentStatus": "active | revoked | unknown",
  "issuerStatus": "active | suspended | revoked | unknown",
  "keyStatus": "usable | historical_rotated | compromised | unknown",
  "externalEvidence": "demo_only | scoped_evidence | stale | absent",
  "chainObservation": {
    "network": "preprod",
    "source": "configured provider identifier",
    "observedAt": "RFC3339 timestamp",
    "blockHash": "actual hash or null",
    "depth": "actual integer string or null",
    "freshness": "fresh | stale | unavailable"
  },
  "limitations": []
}
```

The strings separated by `|` above document enum alternatives; they are not a runnable response or actual verification result. Concrete responses contain one member. No chain source → unknown current status, regardless of a locally valid signature. Mismatch stops a file-match claim but does not assert fraud. A revoked issuer cannot be hidden by a “latest” document result.

## Errors, limits, and retries

| HTTP | Code examples | Client action |
| --- | --- | --- |
| 400 | `INVALID_SCHEMA`, `INVALID_ENCODING`, `INVALID_SIGNATURE` | Correct input; never retry blindly |
| 401/403 | `SESSION_REQUIRED`, `ACCESS_DENIED` | Authenticate or obtain a valid grant |
| 404 | `NOT_FOUND` | For missing or inaccessible private object, avoid existence disclosure |
| 409 | `STALE_STATE`, `IDEMPOTENCY_CONFLICT`, `PLAN_BODY_MISMATCH`, `CASE_DELETING` | Refresh/review; new signed plan only after explicit user action |
| 410 | `EXPIRED_RESOURCE` | New login token/plan as appropriate |
| 413/415/422 | `FILE_TOO_LARGE`, `UNSUPPORTED_TYPE`, `UNREADABLE_DOCUMENT` | Supported input or manual review |
| 429 | `RATE_LIMITED`, `ANALYSIS_BUDGET_EXHAUSTED` | Respect Retry-After; do not run paid calls |
| 502/503 | `CHAIN_UNAVAILABLE`, `MODEL_UNAVAILABLE`, `DEPENDENCY_UNREADY` | Show incomplete/unknown, bounded retry |

Initial limits to tune with measured use: login 5 failed attempts/minute per IP/token bucket; public reads 60/minute per IP; mutations 20/minute per session; one active comparison per case and one global model job; prepared transaction/CBOR cap derived from configured network limits and bounded HTTP maximum. Store/track limits server-side for the one-instance demo. Do not claim these are sufficient production anti-abuse controls.

## Optional Midnight API boundary

No remote proving or witness-upload endpoint is in the MVP. If the optional gate passes, the local proof tool exposes a documented command to generate/register/prove/revoke synthetic records using the pinned Compact artifacts; the web app reads only public proof results by expected contract/record/challenge. Define and test any new endpoints in this file before implementation, including authentication and freshness semantics. Never return `proofVerified: true` from a timer or fixture.


## Implemented local viewer public-only routes

GET /api/public/pilot/1 and GET /api/public/pilot/2 use the independent pinned P2 verifier, return CONFIRMED only for authenticated public history and fresh provider evidence, with fileMatch unavailable. Other revision numbers, query strings, request bodies, mutation methods and cross-origin requests are refused. No arbitrary provider selection, private file or opening is accepted by these routes. Loopback-only server, one active bounded read; client discards stale observations, keeps local bundle claims and private commitment verification separate. No P3 live deployment claim. See evidence/p5/README.md.
