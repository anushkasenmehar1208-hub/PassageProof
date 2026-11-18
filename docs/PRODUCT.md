# Product specification

Design baseline: 16 November 2026. Approval and implementation status live only in [PROJECT_STATUS.md](../PROJECT_STATUS.md).

## Problem and intended outcome

A worker may receive an offer, a later contract, and a fee request through different intermediaries. PassageProof helps preserve an issuer-attributed original, reveal changes, and give a counselor a reproducible evidence package. It cannot determine whether the underlying job exists or whether signed terms are fair or lawful.

The initial wedge is **compare the offer you were given with the contract you are now asked to accept**. The core demonstration follows one synthetic worker, one explicitly fictional issuer, an original English contract, an unauthorized altered copy, and an authorized second revision. A synthetic fee receipt is a secondary document. No actual migrant-worker documents are collected during the hackathon.

## Users and jobs

| User | Job | Access |
| --- | --- | --- |
| Worker or family member | Check a supplied document and understand changed terms | Private bundle and document; no blockchain wallet needed |
| Counselor or support organization | Review evidence with the worker and suggest next checks | Explicitly shared private bundle/report; recipient copies are not revocable; in-app grants deferred |
| Issuer representative | Sign and publish authorized document versions | Local signer and authorized testnet wallet; hosted issuer account deferred |
| Registry administrator | Enroll a demo issuer, change keys, suspend or revoke authorization | Separate governance wallet; cannot silently overwrite history |
| Independent verifier/judge | Repeat cryptographic checks and inspect real transactions | Open verifier, deployment manifest, supplied private bundle, chain access |

## MVP: must ship

- One synthetic issuer enrollment with a pinned registry asset and key-binding evidence clearly marked `demo_only`.
- Raw-file commitment, detached issuer signature, and Cardano state token with enforced first issuance, revision linkage, authorization, rotation, suspension, and terminal revocation.
- Independently executable verification: file match, signature, historically authorized key, current revision, current registry/key status, and chain freshness reported separately.
- Local issuer/governance CLIs and minimal browser viewer for local file verification, revision state and comparison reports. Any wallet bridge handles public transaction bytes only. Viewer supports 360 px, keyboard navigation and text status labels; a hosted issuer dashboard is deferred.
- Private local bundles/reports and explicit export, protected app-managed local saves, access checks, expiry/cleanup and redacted logs; synthetic PDFs only. Hosted private case storage, accounts, grants and durable jobs are deferred. Exported copies remain sensitive and cannot be recalled.
- Narrow English text-PDF salary/fee/employer comparison with deterministic changes and real AI-assisted explanations backed by source spans. Unsupported/unreadable documents yield incomplete results; broader clauses are deferred.
- Genuine Preprod transaction evidence, security-negative tests, reproducible setup instructions, public repository, Apache-2.0 LICENSE, and a 2–4 minute demo.

The minimal blockchain slice ships first, before viewer polish or AI. P0.1 retains core provenance/privacy goals while deferring multiuser infrastructure; deferred requirements stay in the API/database/security specifications as activation gates. A final submission without a tested AI call must describe itself as a deterministic comparison prototype and record the scope reduction; it cannot silently count rules as AI.

## Optional and excluded scope

Optional: one real Midnight fee-bound proof, reviewed Sinhala/Tamil interface labels, a small consented usability study, and a second read provider for cross-checking chain state. English source-document processing is the baseline; translated explanations and multilingual OCR require separate evaluation.

Excluded from this deadline: job marketplace, escrow, remittances, payments, production/mainnet use, passport verification, visa verification, automatic government integration, fraud scoring, public worker profiles, mobile apps, decentralized storage of documents, arbitrary OCR, legal advice, and a trustless cross-chain bridge. No agency is presented as a partner without evidence.

## Truthful result model

Never compress these into one green “Verified” badge:

| Dimension | Example wording | What it means |
| --- | --- | --- |
| File integrity | “Matches signed revision 1” / “File differs” | Exact bytes match the private opening of a signed commitment |
| Issuer signature | “Signature valid for key epoch 0” | Mathematical signature result |
| Chain authorization | “Key authorized when revision was anchored” | Registry reference and contract history establish permission then |
| Revision | “Latest confirmed revision” / “Superseded by revision 2” | Relative to a named chain observation, not indefinite freshness |
| Current trust | “Issuer suspended” / “Key history marked compromised” | Current registry restriction; not erased by a historical signature |
| External evidence | “Demo identity only” / “Agency licence listing checked on DATE” | Narrow evidence scope, source, reviewer, and expiry |
| Analysis | “Salary differs; review pages 1 and 2” | Advisory comparison with citations, not a fraud finding |
| Availability | “Current chain status unavailable” | Do not substitute a cached success for a current check |

Unanchored signed material can show “signature valid; not anchored.” A different file alone does not prove an unauthorized legal change: re-exporting a PDF can change its bytes. Use “does not match this signed revision”; a separately signed newer revision may be legitimate. Worker acknowledgment is separate from issuer authorization and is not implemented as legal consent.

## Official-source verification limits

SLBFE provides a [licensed agency search](https://applications.slbfe.lk/feb/la/la_main.asp?LID=1). This is a possible source for a human review, not a documented PassageProof API or proof of a particular person's authority to sign. No official API access, partnership, endorsement, or automated integration has been established.

A future reviewer must record the exact claim checked, organization identifier, source URL, retrieved time, result, supporting evidence digest, expiry/recheck date, and how control of the signing key was bound to the organization through an independently obtained contact. An agency listing cannot establish a specific employer, job order, visa, contract, or representative's authority. A name/logo/domain match alone is insufficient. Expired evidence becomes stale; missing evidence is unknown. In the demo, all issuer identity evidence stays `demo_only`, even if an official search link is displayed.

Fee rules initially compare a receipt to the signed agreed amount, in the same currency and period. They do not infer a Sri Lankan statutory ceiling or illegal fee. Any future legal rule needs a current authoritative source, jurisdiction, scope, effective dates, and expert review.

## Adoption and sustainability hypotheses

Initial adoption route: an NGO/counseling desk or ethical recruitment organization helps workers preserve and compare documents. Workers verify for free without a wallet; issuers fund anchoring and an organization could fund hosted case management. These are hypotheses, not customer validation or revenue claims. Do not sell worker data or charge to reveal safety findings.

Adoption obstacles are issuer cooperation, key custody, inconsistent document formats, intermittent connectivity, language needs, and organizations unwilling to expose revision history. A worker can compare unsigned documents, but provenance stays unavailable until a participating issuer signs. Blockchain provides a shared, independently readable authorization/revision history beyond one operator's database; it cannot force dishonest issuers to participate or tell the truth.

Planned discovery: three short sessions with suitable adult volunteers or counselors using synthetic cases only; record task success, time to identify a salary change, whether “signature valid” was mistaken for official approval, willingness to adopt, and objections. Obtain consent; do not claim external validation if recruitment fails. Contacting people requires a separate user instruction. Store anonymized notes, not names or private stories.

## Evaluation and demo

Internal targets: all curated tampering cases detected by byte verification; all cryptographic outputs reproducible outside the web app; every displayed AI factual change has validated source spans; no fabricated official verification; no private fields in transaction payloads. Three usability sessions and a sub-three-minute worker task are goals to measure, not achieved metrics.

Proposed 3-minute narrative:

1. 0:00–0:25: synthetic worker receives a changed salary/fee request; explain the harm and scope.
2. 0:25–1:10: verify the issuer-signed original and display a real Preprod transaction plus separate trust labels.
3. 1:10–1:50: altered file fails integrity; report highlights exact salary/fee changes with page references.
4. 1:50–2:30: submit an authorized revision, show pending then confirmed state, show the old version as superseded. Use a clearly labeled prior recording if testnet timing exceeds the live slot.
5. 2:30–3:00: show independent verification and revocation evidence; explain adoption hypothesis and limitations. Add a short Midnight proof only if it passed its gate; shorten other sections to stay under four minutes.

Submission priorities, matching the [official judging criteria](https://www.coinceylon.com/unihack2026/):

| Criterion | Weight | Planned evidence |
| --- | --- | --- |
| Innovation | 20% | Worker-controlled private bundle, authorized revision history, optional real selective-disclosure proof |
| Technical execution | 25% | Aiken enforcement, real Preprod receipts, independent verifier and adversarial tests |
| Viability and adoption | 30% | Narrow counselor/issuer entry point, payer hypothesis, practical obstacles and honest usability evidence |
| Pitch and demo | 25% | One understandable worker story, visible changed terms, live/recorded evidence clearly distinguished |

Winning is an aspiration, not an outcome the architecture can guarantee.
