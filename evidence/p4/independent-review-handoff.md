# Private milestone: blind teammate review and browser portability

## Independent review still pending

Download [the blinded ZIP](PassageProof-blind-review-v1.zip) and share only the ZIP, not this branch, the existing evaluation files, or an answer key. It holds 20 pairs of synthetic PDFs and a blank 60-row CSV. The reviewer must label the cases from source documents, cite evidence, and attest that they did not see the answers in advance. Keep the returned CSV unchanged before scoring and handle disagreements separately. No human results are recorded yet. The private scorer and answer map stay outside the repository.

Existing automated evaluation: 20/20 expected finding sets, six held-out pairs, 8/8 eligible local-model requests. The implementer knew the frozen labels. Those results are not independent labels, not a general accuracy estimate, and not a substitute for human usability.

## Phase 5 compatibility result

The live public pilot now uses the baseline AbortController API rather than newer AbortSignal.any/timeout statics. Six focused viewer tests and a production build passed. Chromium 159.0.8154.6 and Microsoft Edge 157.0.4341.60 passed with the newer statics removed and no wallet extension: live current/superseded states, simulated provider outage → Unknown, and no extra browser network. The synthetic local PDF and report walkthrough also passed on Edge.

The worker flow is wallet-free. Dedicated Preprod issuer/governance signing used the local macOS Keychain workflow verified by the P3 receipts. This is not a claim of Safari or browser-wallet extension compatibility. Human usability is still pending.
