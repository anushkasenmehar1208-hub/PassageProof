# Phase 5 browser baseline

Run from the repository root with the pinned Node/npm toolchain:

```sh
npm ci
npm run build
npm run viewer:build
npm run viewer:serve
```

Open http://127.0.0.1:4317 in a browser. The production Next.js static export is served only on loopback, with read-only GET/HEAD and CSP/referrer/no-store headers. No API or private upload endpoint. Stop the server with Ctrl+C. The synthetic example is illustrative, not a live AI run.

For automated Chromium acceptance, stop the viewer server first, then run `node tools/viewer/test.mjs`. Set PP_CHROMIUM to a compatible installed Chromium executable if the default local path is unavailable. This test uses only generated synthetic PDF/bundle/report data. Browser screenshots are ignored local artifacts.

## Recorded baseline checks

- Next.js 16.4.6 / React 19.3.1 static production build passed.
- Chromium 360px no horizontal overflow, skip-link keyboard focus, matching original PDF and modified PDF rejection, Ed25519 check against the supplied untrusted key, bundle revision shown with current status unknown.
- Real P4 deterministic report import, cited before/after salary excerpts, explicit consent before download, reset, zero external network requests/POSTs and empty local/session storage, IndexedDB and service worker registrations during the test.
- 241/241 Node tests passed; npm production audit reported 0 known advisories at check time.
- The browser checks a local selected revision header/signature and commitment against a supplied bundle; it does NOT independently authenticate complete lifecycle history, validate the issuer's identity, or establish current chain state. Imported reports are not independently re-extracted or authenticated. The local CLI remains the independent chain verifier. Browser export is a deliberate plaintext download, not a promise of owner-only OS permissions or automatic deletion.
- Remaining: connect independent live verification evidence without overstating trust, issuer-wallet supported integration tests, outage/invalid-input checks, clean setup outside existing workspace, consented usability sessions/adoption review and independent teammate review. No outreach performed. P3/P4 acceptance remains open.

## Adoption hypothesis

Counselor or support desk helps a worker preserve and compare offer/contract documents. Worker verification is free without a wallet. Participating issuers pay their own anchor fees; organizational case-support funding is a hypothesis, not revenue. A shared ledger makes revision authorization independently inspectable but does not establish legal fairness or real job existence. Synthetic usability target: identify salary change and export evidence within three minutes, correctly distinguish signature from official approval. No participant evidence collected yet.
