"""Prepare an offline, allowlisted release candidate. Never publish or transfer."""
from pathlib import Path
import hashlib, json, subprocess, sys
root=Path(__file__).resolve().parents[2]
out=root/".toolchains"/"p7-public-candidate"
if out.exists():
    raise SystemExit("Candidate already exists; preserve for review and choose a new version explicitly.")
revision=subprocess.check_output(["git","rev-parse","HEAD"],cwd=root,text=True).strip()
files=subprocess.check_output(["git","ls-tree","-r","--name-only",revision],cwd=root,text=True).splitlines()
exact={".gitignore",".node-version","LICENSE","package.json","package-lock.json","tsconfig.json"}
prefixes=("apps/viewer/","contracts/cardano/","packages/protocol/","tools/analysis/","tools/viewer/","evidence/p2.1/","evidence/p2.2/","evidence/p3.1/","evidence/p4/")
allowed_cardano={"tools/cardano/pilot_artifacts.py","tools/cardano/lifecycle_artifacts.py","tools/cardano/verify_first_issue_aiken.mjs","tools/cardano/verify_pilot_manifest.py","tools/cardano/revision_header_oracle.py","tools/cardano/local_storage_crypto.swift","tools/cardano/test_local_storage_keychain.mjs","tools/cardano/lifecycle_key_vault.swift","tools/cardano/preprod_key_vault.swift","tools/cardano/derive_bootstrap.py"}
out.mkdir(mode=0o700)
for name in files:
    if not (name in exact or name in allowed_cardano or name.startswith(prefixes)):continue
    target=out/name
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes(subprocess.check_output(["git","show",revision+":"+name],cwd=root))
(out/"README.md").write_text("""# PassageProof | Team Lunafy

A worker-first, local document provenance and evidence comparison prototype for UniHack 2026. Apache-2.0. All examples are synthetic; Cardano Preprod only.

## Demonstrated scope

- Actual Cardano Preprod pilot issuance and revision, independently checked against a pinned trust root and fresh hosted-provider evidence.
- Local browser commitment inspection, exact-byte matching against the confirmed pilot with an operator-supplied private opening, and tamper rejection. Worker needs no wallet. Arbitrary bundles do not establish current chain authorization.
- Narrow English PDF comparison of salary, fee and employer terms, exact cited excerpts, optional bounded local Qwen model and explicit private export.
- New lifecycle candidates compiled and tested locally; not deployed or independently accepted. Optional Midnight research is excluded from this candidate. Human review and adoption validation are pending.

A key signature or chain record does not establish official identity, legal authenticity, fraud, job or visa approval. Never use real worker records or publish private openings. Reports are advisory, not independently re-extracted by the viewer.

## Run

macOS arm64 tested with Node 24.22.3/npm 11.19.1, Aiken 1.1.24. Install the pinned tools from official sources. Run:

```sh
npm ci
npm test
(cd contracts/cardano && aiken fmt --check && aiken check -D)
npm run viewer:build
npm run viewer:serve
```

Open http://127.0.0.1:4317. Click Check live pilot; select revision 2 (current) or 1 (superseded). Public chain checks are read-only and fail closed on stale/unavailable evidence. The public pilot verifier relies on Koios, not a local consensus node. Local PDF matching requires the separately held private synthetic disclosure; no private disclosure is distributed. For browser regression stop the server, set PP_CHROMIUM to a compatible Chromium executable, then run node tools/viewer/test.mjs. For synthetic comparisons and optional local model reproduction see evidence/p4/README.md. No account or hosted API necessary for the local viewer.

The current candidate is not a final competition submission. The local lifecycle, independent human review and issuer workflow gates are open. No new signing, broadcast, publication or real-data use is authorized by these commands.
""")
manifest={"sourceRevision":revision,"scope":"PRIVATE_REVIEW_CANDIDATE_NOT_PUBLISHED","files":{str(p.relative_to(out)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(out.rglob("*")) if p.is_file()}}
(out/"SOURCE-MANIFEST.json").write_text(json.dumps(manifest,indent=2)+"\n")
print("Candidate:",out,"files:",len(manifest["files"]),"source:",revision)
