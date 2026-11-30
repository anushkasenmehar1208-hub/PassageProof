# Release rehearsal — 30 November 2026

Private development candidate, not a submitted release.

## Evidence and reproduction

Pinned macOS arm64, Node 24.22.3/npm 11.19.1/Aiken 1.1.24. Core:

```sh
npm ci
PASSAGEPROOF_REPLAY_AIKEN="$PWD/.toolchains/aiken-aarch64-apple-darwin/aiken" npm test
(cd contracts/cardano && aiken fmt --check && aiken check -D)
npm run viewer:build
node tools/viewer/test.mjs
```

Actual regression: 242 Node passes, 219 Aiken checks, zero errors/warnings. Core and optional Midnight production npm audits zero known advisories at check time. Extended Chromium run with PP_TEST_REAL_PRIVATE_PILOT=1 and PP_TEST_REAL_LOCAL_MODEL=1 passed, requiring the owner-held synthetic demo vault and local Ollama model. Static symlink escape refused and changed file selections immediately invalidate old result/consent. Logs in ignored .toolchains/p7-* files. No testnet writes.

Private draft video: run node tools/release/capture-demo.mjs then python3 tools/release/render-demo.py after build, with local synthetic pilot vault, real local Qwen, Chromium, macOS say and ffmpeg. Nine actual screenshot scenes plus narration, 184.05 seconds, 9,338,822 bytes. Not a continuous live screen recording; human visual/audio review and publication approval pending. No private disclosure content included intentionally; review every frame before publishing.

## Submission checklist

- [x] Apache-2.0 LICENSE and reproducible core viewer
- [x] Real P2 read-only smoke; local AI integration and automated regression
- [x] Draft narrated demo within 2–4 minutes
- [ ] Owner accepts official GitHub invitation; confirm maintain/write access
- [ ] P3 live lifecycle acceptance and receipts
- [ ] P4 independent teammate review
- [ ] P5 participant usability and issuer workflow review
- [ ] Optional P6: omit from claims unless independently verified and network accepted
- [ ] Review a clean source-only public snapshot (exclude private status, signing artifacts, logs, raw PDFs, private disclosure, tokens, keys, and historical private Git history; scan and reproduce snapshot)
- [ ] Human review video, source claims, license and documentation; explicit approval to publish
- [ ] Official repository and video accessibility; submission confirmation

Deadline 14 December 2026 noon Sri Lanka time; internal target 13 December 18:00. Do not publish private development history. No public repository push, actual upload, or final submission performed.
