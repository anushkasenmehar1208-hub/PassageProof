# Phase 4 additional AI-label cross-check

The submitted CSV was archived separately and checked byte-for-byte against the upload. All 60 required labels passed the frozen scorer's schema and citation checks. All 60 reasons were marked "AI evaluation only"; reviewer identity and independent, unaided human provenance were not attested. This result is recorded as an additional AI-label cross-check, not teammate acceptance or human usability.

| Scope | Exact field labels | Exact full cases |
| --- | ---: | ---: |
| All synthetic fixtures | 56/60 | 16/20 |
| Frozen holdout subset | 17/18 | 5/6 |

These counts measure label agreement with the frozen single-author reference, not model accuracy on real documents. They are separate from the earlier 20/20 pipeline result with known reference labels. Two salary differences in currency or pay period were called changed instead of uncertain: the product deliberately flags the difference while withholding an amount comparison across incompatible units. Two agreed-vs-received fee differences were called uncertain instead of changed: the product flags a receipt discrepancy for verification, not a change to the agreed fee or a legal conclusion. These are comparison-policy differences; all four are retained for human adjudication. No product code or frozen labels changed.

A teammate must still label the blinded PDFs independently, without seeing the answer key, automated labels or this reconciliation. Archive their original CSV and obtain their attestation before treating any score as a human review. Do not include the returned CSV, answer key or this internal reconciliation in the public candidate.
