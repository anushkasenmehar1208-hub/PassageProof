import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as L from "@midnightntwrk/ledger-v9";
import * as runtime from "@midnight-ntwrk/compact-runtime";
import { Zkir, provingProvider } from "@midnightntwrk/zkir-v3";
import { Contract } from "./generated/contract/index.js";
import { NETWORK, apply } from "./offline-ledger.mjs";

const INDEPENDENT_VERIFIER_TIMEOUT_MS = 15_000;
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const load = (path) => readFileSync(new URL(path, import.meta.url));
const paramsBytes = load("../../.toolchains/midnight-0.36.1/srs/bls_midnight_2p13");
assert.equal(
  sha256(paramsBytes),
  "d3324910969c4cc54143b8045b649e5c3a4bd5fb7b8f85fe1b770f640ce1c803",
);

const names = ["register", "proveWithinAgreedCap", "revoke"];
const keys = new Map(
  names.map((name) => [
    name,
    {
      proverKey: load(`generated/keys/${name}.prover`),
      verifierKey: load(`generated/keys/${name}.verifier`),
      ir: load(`generated/zkir/${name}.bzkir`),
    },
  ]),
);
const provider = provingProvider({
  lookupKey: async (name) => keys.get(name),
  getParams: async (k) => {
    assert.equal(k, 13);
    return paramsBytes;
  },
});

const bytes = () => new Uint8Array(randomBytes(32));
const domain = new Uint8Array(32);
domain.set(new TextEncoder().encode("PassageProof:fee-admin:v1"));
const authorityType = new runtime.CompactTypeVector(
  2,
  new runtime.CompactTypeBytes(32),
);
const wallet = { bytes: new Uint8Array(32) };
const secret = bytes();
const opening = bytes();
const id = bytes();
const link = bytes();
const nonce = bytes();
const privateState = { secret, opening, amount: 98765n };
const contract = new Contract({
  adminSecret: ({ privateState: state }) => [state, state.secret],
  feeAmount: ({ privateState: state }) => [state, state.amount],
  feeOpening: ({ privateState: state }) => [state, state.opening],
});
const authority = runtime.persistentHash(authorityType, [domain, secret]);
const initial = await contract.initialState(
  runtime.createConstructorContext(privateState, wallet),
  authority,
);
let compactState = initial.currentContractState.data;
const call = async (name, args, state = privateState, contractAddress) => {
  const context = runtime.createCircuitContext({
    circuitId: name,
    contractAddress,
    coinPublicKeyOrZswapState: wallet,
    contractState: compactState,
    privateState: state,
  });
  const result = await contract.circuits[name](context, ...args);
  compactState = result.context.callContext.currentQueryContext.state;
  return result;
};

const state = L.ContractState.deserialize(initial.currentContractState.serialize());
for (const [name, key] of keys) {
  assert.equal(Zkir.deserialize(key.ir).getK(), 13);
  const operation = new L.ContractOperation();
  operation.verifierKey = key.verifierKey;
  state.setOperation(name, operation);
}
const deploy = new L.ContractDeploy(state);
const address = deploy.address;
const now = new Date();
const ttl = new Date(+now + 300_000);
const cost = L.CostModel.initialCostModel();
const params = L.LedgerParameters.initialParameters();
let ledger = L.LedgerState.blank(NETWORK);
const transactions = [];
const proveMs = {};
const negativeCircuitChecks = [];

async function record(name, transaction) {
  const started = performance.now();
  const ready = (await transaction.prove(provider, cost)).bind();
  proveMs[name] = Math.round(performance.now() - started);
  const serialized = Buffer.from(ready.serialize());
  assert(
    !serialized.includes(Buffer.from(opening)) &&
      !serialized.includes(Buffer.from(secret)),
    "Witness bytes found in serialized transaction",
  );
  transactions.push(serialized.toString("base64"));
  ledger = apply(ledger, ready, now);
}

try {
  await record(
    "deploy",
    L.Transaction.fromParts(
      NETWORK,
      undefined,
      undefined,
      L.Intent.new(ttl).addDeploy(deploy),
    ),
  );
  const argumentsByCircuit = [
    [id, link, 1n, 100000n],
    [id, nonce],
    [id],
  ];
  for (const [index, name] of names.entries()) {
    if (name === "proveWithinAgreedCap") {
      await assert.rejects(call(name, [bytes(), nonce], privateState, address));
      negativeCircuitChecks.push("incorrect record/public input rejected");
      await assert.rejects(
        call(name, [id, nonce], { ...privateState, opening: bytes() }, address),
      );
      negativeCircuitChecks.push("wrong opening rejected");
      await assert.rejects(
        call(name, [id, nonce], { ...privateState, amount: 98766n }, address),
      );
      negativeCircuitChecks.push("wrong amount rejected");
      await assert.rejects(
        call(name, [id, nonce], { ...privateState, amount: 100001n }, address),
      );
      negativeCircuitChecks.push("over-cap amount rejected");
    }
    const result = await call(name, argumentsByCircuit[index], privateState, address);
    const trace = result.context.callProofDataTrace;
    assert.equal(trace.length, 1);
    const circuit = trace[0];
    assert.equal(circuit.circuitId, name);
    assert.equal(circuit.contractAddress, address);
    assert.equal(circuit.zswapLocalState.inputs.length, 0);
    assert.equal(circuit.zswapLocalState.outputs.length, 0);
    const ledgerState = ledger.index(address);
    const query = new L.QueryContext(ledgerState.data, address);
    const preTranscript = new L.PreTranscript(query, circuit.publicTranscript);
    const callPartition = new L.PrePartitionContractCall(
      address,
      name,
      ledgerState.operation(name),
      preTranscript,
      circuit.privateTranscriptOutputs,
      circuit.input,
      circuit.output,
      L.communicationCommitmentRandomness(),
      name,
    );
    await record(
      name,
      L.Transaction.fromParts(NETWORK).addCalls(
        { tag: "first" },
        [callPartition],
        params,
        ttl,
      ),
    );
    if (name === "proveWithinAgreedCap") {
      await assert.rejects(call(name, [id, nonce], privateState, address));
      negativeCircuitChecks.push("consumed challenge replay rejected by circuit");
    }
    if (name === "revoke") {
      await assert.rejects(call("proveWithinAgreedCap", [id, bytes()], privateState, address));
      negativeCircuitChecks.push("revoked record proof rejected by circuit");
    }
  }
} finally {
  secret.fill(0);
  opening.fill(0);
}

const hex = (value) => Buffer.from(value).toString("hex");
const payload = {
  time: now.toISOString(),
  address,
  transactions,
  id: hex(id),
  link: hex(link),
  nonce: hex(nonce),
};
if (process.env.PASSAGEPROOF_P6_BUNDLE_OUT) {
  writeFileSync(process.env.PASSAGEPROOF_P6_BUNDLE_OUT, `${JSON.stringify(payload)}\n`, {
    mode: 0o600,
    flag: "wx",
  });
}
const childStarted = performance.now();
const results = spawnSync(
  process.execPath,
  [fileURLToPath(new URL("./offline-verifier.mjs", import.meta.url))],
  {
    input: JSON.stringify(payload),
    encoding: "utf8",
    timeout: INDEPENDENT_VERIFIER_TIMEOUT_MS,
    maxBuffer: 1024 * 1024,
  },
);
const childElapsedMs = Math.round(performance.now() - childStarted);
if (results.status !== 0) {
  throw Error(
    results.error?.message ??
      `Independent verifier failed (${results.status}): ${results.stderr}`,
  );
}
console.log(
  JSON.stringify(
    {
      scope: "OFFLINE_LEDGER_9_ONLY",
      proveMs,
      negativeCircuitChecks,
      independentVerifierTimeoutMs: INDEPENDENT_VERIFIER_TIMEOUT_MS,
      childElapsedMs,
      ...JSON.parse(results.stdout),
      witnessByteScan: "no literal opening or issuer secret found",
      witnessesPassedToVerifier: false,
      publicTestnet: false,
    },
    null,
    2,
  ),
);
