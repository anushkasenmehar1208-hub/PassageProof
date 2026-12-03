import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import * as L from "@midnightntwrk/ledger-v9";
import * as C from "@midnight-ntwrk/compact-runtime";
import { ledger as readCompact } from "./generated/contract/index.js";
import { inspectState } from "./preview-contract-reader.mjs";
import { NETWORK, apply, deserialize, strict } from "./offline-ledger.mjs";

const started = performance.now();
const stages = {};
const measure = (name, fn) => {
  const before = performance.now();
  const result = fn();
  stages[name] = Math.round(performance.now() - before);
  return result;
};

const payload = JSON.parse(readFileSync(0, "utf8"));
const { time, address, transactions } = payload;
const now = new Date(time);
const id = Buffer.from(payload.id, "hex");
const link = Buffer.from(payload.link, "hex");
const nonce = Buffer.from(payload.nonce, "hex");
assert.equal(transactions.length, 4);
const raw = transactions.map((transaction) => Buffer.from(transaction, "base64"));
const [deploy, register, proof, revoke] = measure("deserializeMs", () =>
  raw.map(deserialize),
);
const names = ["register", "proveWithinAgreedCap", "revoke"];
const action = (transaction) => {
  const actions = [...transaction.intents.values()].flatMap((intent) => intent.actions);
  assert.equal(actions.length, 1);
  return actions[0];
};
assert.equal(action(deploy).address, address);
for (const [index, transaction] of [register, proof, revoke].entries()) {
  const item = action(transaction);
  assert.equal(item.address, address);
  const entryPoint =
    typeof item.entryPoint === "string"
      ? item.entryPoint
      : Buffer.from(item.entryPoint).toString();
  assert.equal(entryPoint, names[index]);
}

let ledger = L.LedgerState.blank(NETWORK);
const state = () =>
  readCompact(C.ContractState.deserialize(ledger.index(address).serialize()).data);
const applyMeasured = (name, transaction) => {
  const before = performance.now();
  ledger = apply(ledger, transaction, now);
  stages[name] = Math.round(performance.now() - before);
};

applyMeasured("verifyDeployMs", deploy);
for (const name of names) {
  assert.deepEqual(
    Buffer.from(ledger.index(address).operation(name).verifierKey),
    readFileSync(new URL(`generated/keys/${name}.verifier`, import.meta.url)),
  );
}
const issuerHash=Buffer.from(state().issuerHash).toString("hex");
const expected={issuerHash,recordId:payload.id,challenge:payload.nonce};
const inspect=()=>inspectState(ledger.index(address),expected);
const initialView=inspect();assert.equal(initialView.record,null);assert.equal(initialView.challengeRecord,null);assert.equal(initialView.immutableOperations,true);
applyMeasured("verifyRegisterMs", register);
const record = () => state().records.lookup(id);
assert.equal(record().active, true);
assert.equal(record().cap, 100000n);
assert.equal(record().currency, 1n);
assert.deepEqual(Buffer.from(record().cardanoLink), link);
assert(!state().consumedChallenges.member(nonce));
const registered=inspect();assert.equal(registered.record.active,true);assert.equal(registered.record.cardanoLink,payload.link);assert.equal(registered.record.currency,"1");assert.equal(registered.record.cap,"100000");assert.equal(registered.recordCount,"1");assert.equal(registered.challengeRecord,null);

// Corrupt the serialized proof itself. The canonical proof decoder must reject
// at least one single-byte alteration; the untouched proof is then subjected
// to strict cryptographic verification below as part of the full transaction.
const attachedProof = Buffer.from(action(proof).proof.serialize());
let tamperedProofRejected;
measure("tamperSearchMs", () => {
  for (let offset = 0; offset < attachedProof.length && !tamperedProofRejected; offset += 1) {
    const changed = Buffer.from(attachedProof);
    changed[offset] ^= 1;
    try {
      L.Proof.deserialize(changed);
    } catch (error) {
      tamperedProofRejected = `proof decode: ${String(error).slice(0, 150)}`;
    }
  }
});
assert(
  tamperedProofRejected,
  "A single-byte proof alteration was not rejected by the canonical proof decoder",
);

applyMeasured("verifyFeeCapProofMs", proof);
assert.deepEqual(Buffer.from(state().consumedChallenges.lookup(nonce)), id);
const proved=inspect();assert.deepEqual(proved.record,registered.record);assert.equal(proved.challengeRecord,payload.id);assert.equal(proved.consumedChallengeCount,"1");
assert.throws(() => apply(ledger, proof, now));
applyMeasured("verifyRevokeMs", revoke);
assert.equal(record().active, false);
const revoked=inspect();assert.deepEqual(revoked.record,{...registered.record,active:false});assert.equal(revoked.challengeRecord,payload.id);assert.equal(revoked.consumedChallengeCount,"1");
assert.throws(() => apply(ledger, proof, now));

console.log(
  JSON.stringify({
    accepted: ["deploy", ...names],
    stages,
    totalVerifierMs: Math.round(performance.now() - started),
    peakRssBytes: process.resourceUsage().maxRSS * 1024,
    tamperedProofRejected,
    replayRejected: true,
    revokedReplayRejected: true,
    expectedPublicState: true,
    independentStateReaderStages: ["empty", "registered", "proof-consumed", "revoked"],
    pinnedOperationsAndImmutableAuthority: true,
    contractProofVerification: true,
    balancing: false,
    proofBytes: attachedProof.length,
  }),
);
