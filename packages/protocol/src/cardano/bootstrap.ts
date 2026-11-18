import {
  applyParamsToScript, AssetId, blake2b, CredentialType, deserializeAddress, deserializeTx,
  HexBlob, normalizePlutusScript, OfflineEvaluatorScalus, PlutusV3Script,
  RedeemerTag, resolvePlutusScriptAddress, resolvePlutusScriptHash, Transaction, TransactionBody,
} from "@meshsdk/core-cst";
import { getUtxoMinLovelace, MeshTxBuilder } from "@meshsdk/transaction";
import { assetName, enrollment, hex, sha256 } from "../encoding.js";
import { constr, encodeData, type PlutusData } from "../plutus-data.js";
import { encodeRedeemer, encodeRegistryDatum } from "../state-codec.js";
import { verifyDigest } from "../signature.js";
import { parseRef, type ChainOutput, type Execution, type PreprodParameters, type Snapshot, type TxRef } from "./preprod.js";

const BLUEPRINT_SHA256 = "ba7893d056d40bf5718e4326d261af771669bc0dd1ce7b57709ec79cbc803cda";
const SIGNING_SIZE_RESERVE = 220; // Two Shelley vkey witnesses plus CBOR framing.
const PRICE_SCALE = 10n ** 12n;
const TESTNET = 0;
const VALIDITY_SLOTS = 600;

type Applied = { single: string; mesh: string; hash: string; address: string };
export type BootstrapParameters = {
  deploymentId: string; governancePaymentKeyHash: string; issuerPaymentKeyHash: string;
  issuerPublicKey: string; enrollmentProof: string;
};
export type BootstrapRequest = {
  chain: Snapshot; seed: ChainOutput; collateral: ChainOutput;
  settings: BootstrapParameters; blueprint: Uint8Array;
};
export type BootstrapScripts = { registry: Applied; mint: Applied; assetName: string };
type Context = ReturnType<typeof prepare>;
type MeshUtxo = Parameters<OfflineEvaluatorScalus["evaluateTx"]>[1];
type Amount = { unit: string; quantity: string };

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function digest(bytes: Uint8Array): string { return sha256(bytes).toString("hex"); }
function refKey(ref: TxRef): string { return `${ref.txHash}#${ref.outputIndex}`; }
function money(value: bigint): Amount { return { unit: "lovelace", quantity: value.toString() }; }
function ceil(numerator: bigint, denominator: bigint) { return (numerator + denominator - 1n) / denominator; }
function rationalPrice(price: number): bigint {
  const exact = price.toFixed(12);
  check(Number(exact) === price && price > 0 && price < 1000, "Unsupported execution price precision");
  return BigInt(exact.replace(".", ""));
}

export function applyBootstrapScripts(blueprint: Uint8Array, seed: TxRef,
  deploymentId: string, governancePaymentKeyHash: string): BootstrapScripts {
  check(digest(blueprint) === BLUEPRINT_SHA256, "Unpinned bootstrap blueprint");
  parseRef(refKey(seed));
  const parsed = JSON.parse(Buffer.from(blueprint).toString("utf8")) as
    { preamble: { plutusVersion: string }; validators: { title: string; compiledCode: string }[] };
  check(parsed.preamble.plutusVersion === "v3", "Expected Plutus V3");
  const apply = (title: string, parameters: PlutusData[]): Applied => {
    const template = parsed.validators.find(v => v.title === title);
    check(template, "Bootstrap template unavailable");
    const mesh = applyParamsToScript(template.compiledCode, parameters.map(v => encodeData(v).toString("hex")), "CBOR");
    const single = normalizePlutusScript(mesh, "SingleCBOR");
    const hash = new PlutusV3Script(HexBlob(single)).hash().toString();
    const independent = blake2b.hash(HexBlob("03" + single), 28);
    const address = resolvePlutusScriptAddress({ code: mesh, version: "V3" }, TESTNET);
    check(hash === independent && hash === resolvePlutusScriptHash(address), "Applied script hash disagreement");
    return { single, mesh, hash, address };
  };
  const root = [hex(deploymentId, 32), 1n, hex(governancePaymentKeyHash, 28)];
  const registry = apply("registry_state.registry_state.spend", root);
  const outputReference = constr(0, hex(seed.txHash, 32), BigInt(seed.outputIndex));
  const mint = apply("registry_bootstrap.registry_bootstrap.mint", [outputReference, hex(registry.hash, 28), ...root]);
  return { registry, mint, assetName: assetName("registry", seed.txHash, String(seed.outputIndex)).digest.toString("hex") };
}

export function enrollmentDigest(
  scripts: BootstrapScripts, settings: Omit<BootstrapParameters, "enrollmentProof">,
): Buffer {
  return enrollment(Buffer.from(JSON.stringify({
    networkMagic: "1", deploymentId: settings.deploymentId,
    registryPolicy: scripts.mint.hash, registryName: scripts.assetName, newEpoch: "0",
    newTransactionKeyHash: settings.issuerPaymentKeyHash, newDocumentPublicKey: settings.issuerPublicKey,
  })), { networkMagic: "1", deploymentId: settings.deploymentId }).digest;
}

function checkedInput(input: ChainOutput, snapshot: Snapshot, assumeSigners: string[]): void {
  parseRef(refKey(input.ref));
  check(!input.spent && input.height > 0 && input.height <= snapshot.tip.height - 3, "Input is spent or lacks three blocks of depth");
  check(input.assets.length === 0 && !input.hasDatum && !input.hasReferenceScript && input.lovelace > 0n,
    "Seed and collateral must be plain lovelace outputs");
  const address = deserializeAddress(input.address);
  const cred = address.asEnterprise()?.getPaymentCredential() ?? address.asBase()?.getPaymentCredential();
  check(address.getNetworkId() === TESTNET && cred?.type === CredentialType.KeyHash &&
    assumeSigners.includes(cred.hash.toString()) && address.toBech32() === input.address,
  "Input is not a testnet key output owned by an approved signer");
}

export function validateFundingInputs(settings: BootstrapParameters, chain: Snapshot,
  seed: ChainOutput, collateral: ChainOutput): string[] {
  const requiredSigners = [settings.governancePaymentKeyHash, settings.issuerPaymentKeyHash].sort();
  check(requiredSigners[0] !== requiredSigners[1], "Governance and issuer signer must be different");
  requiredSigners.forEach(s => hex(s, 28));
  check(refKey(seed.ref) !== refKey(collateral.ref), "Seed and collateral must be distinct UTxOs");
  checkedInput(seed, chain, requiredSigners);
  checkedInput(collateral, chain, requiredSigners);
  return requiredSigners;
}

function prepare(input: BootstrapRequest) {
  const { chain, settings, seed, collateral } = input;
  const requiredSigners = validateFundingInputs(settings, chain, seed, collateral);
  const scripts = applyBootstrapScripts(input.blueprint, seed.ref, settings.deploymentId, settings.governancePaymentKeyHash);
  const proof = hex(settings.enrollmentProof, 64);
  const expectedDigest = enrollmentDigest(scripts, settings);
  check(verifyDigest(expectedDigest, proof, hex(settings.issuerPublicKey, 32)) === "valid", "Invalid enrollment possession proof");
  const datum = encodeRegistryDatum({
    schemaVersion: 1n, deploymentId: settings.deploymentId,
    registryPolicy: scripts.mint.hash, registryName: scripts.assetName, registryRevision: 0n, keyEpoch: 0n,
    documentPublicKey: settings.issuerPublicKey, transactionKeyHash: settings.issuerPaymentKeyHash,
    status: "active", unsafeThroughEpoch: null,
  }).toString("hex");
  const redeemer = encodeRedeemer("registry_bootstrap", { action: "bootstrap", newKeyProof: settings.enrollmentProof }).toString("hex");
  const unit = scripts.mint.hash + scripts.assetName;
  const nft = { unit, quantity: "1" };
  const minimum = getUtxoMinLovelace({ address: scripts.registry.address, amount: [money(0n), nft], plutusData: datum }, chain.parameters.coinsPerByte);
  return { input, scripts, requiredSigners, datum, redeemer, unit, nft, minimum, expectedDigest: expectedDigest.toString("hex") };
}

function serialize(ctx: Context, fee: bigint, budget: Execution): string {
  const { chain, seed, collateral } = ctx.input;
  const { parameters: p, tip } = chain;
  const change = seed.lovelace - fee - ctx.minimum;
  const totalCollateral = ceil(fee * BigInt(p.collateralPercent), 100n);
  const collateralReturn = collateral.lovelace - totalCollateral;
  check(change >= getUtxoMinLovelace({ address: seed.address, amount: [money(change)] }, p.coinsPerByte),
    "Seed has insufficient lovelace for state, fee and change");
  check(p.maxCollateralInputs >= 1 && collateralReturn >= getUtxoMinLovelace(
    { address: collateral.address, amount: [money(collateralReturn)] }, p.coinsPerByte),
  "Collateral cannot cover the fee and a minimum-ADA return");

  const tx = new MeshTxBuilder({ params: {
    minFeeA: p.feePerByte, minFeeB: p.feeFixed, coinsPerUtxoSize: p.coinsPerByte,
    maxTxSize: p.maxTxSize, maxTxExMem: String(p.maxMemory), maxTxExSteps: String(p.maxSteps),
    maxValSize: p.maxValueSize, priceMem: p.memoryPrice, priceStep: p.stepsPrice,
    collateralPercent: p.collateralPercent, maxCollateralInputs: p.maxCollateralInputs,
    minFeeRefScriptCostPerByte: p.refScriptPrice,
  } });
  tx.setNetwork("preprod").setCostModels(p.costModels)
    .txIn(seed.ref.txHash, seed.ref.outputIndex, [money(seed.lovelace)], seed.address, 0)
    .txInCollateral(collateral.ref.txHash, collateral.ref.outputIndex, [money(collateral.lovelace)], collateral.address)
    .setTotalCollateral(String(totalCollateral)).setCollateralReturnAddress(collateral.address)
    .changeAddress(seed.address).setFee(String(fee))
    .invalidBefore(tip.slot).invalidHereafter(tip.slot + VALIDITY_SLOTS)
    .txOut(ctx.scripts.registry.address, [money(ctx.minimum), ctx.nft]).txOutInlineDatumValue(ctx.datum, "CBOR")
    .txOut(seed.address, [money(change)])
    .mintPlutusScriptV3().mint("1", ctx.scripts.mint.hash, ctx.scripts.assetName)
    .mintingScript(ctx.scripts.mint.mesh).mintRedeemerValue(ctx.redeemer, "CBOR", budget);
  ctx.requiredSigners.forEach(hash => tx.requiredSignerHash(hash));
  const serialized = deserializeTx(tx.completeSync());
  const aux = serialized.auxiliaryData()?.toCore();
  check(!aux?.blob?.size && !aux?.scripts?.length, "SDK introduced unexpected auxiliary content");
  const { auxiliaryDataHash: _omitted, ...core } = serialized.body().toCore();
  // Mesh emits an empty auxiliary envelope by default. Keep it out of the unsigned artifact.
  const body = TransactionBody.fromCore(core);
  body.setNetworkId(TESTNET);
  return new Transaction(body, serialized.witnessSet()).toCbor();
}

function minimumFee(cbor: string, p: PreprodParameters, budget: Execution): bigint {
  const executionFee = ceil(rationalPrice(p.memoryPrice) * BigInt(budget.mem) +
    rationalPrice(p.stepsPrice) * BigInt(budget.steps), PRICE_SCALE);
  return BigInt(p.feeFixed) + BigInt(p.feePerByte) * BigInt(cbor.length / 2 + SIGNING_SIZE_RESERVE) + executionFee;
}

function inspect(ctx: Context, cbor: string, fee: bigint, budget: Execution) {
  const { seed, collateral, chain } = ctx.input;
  const tx = deserializeTx(cbor);
  const body = tx.body();
  const witnesses = tx.witnessSet();
  const refs = (inputs: ReturnType<typeof body.inputs> | undefined) => inputs?.values().map(
    i => `${i.transactionId()}#${i.index()}`) ?? [];
  check(tx.isValid(), "Bootstrap transaction has an invalid script flag");
  check(!tx.auxiliaryData() && !body.auxiliaryDataHash(), "Bootstrap must carry no metadata");
  check((witnesses.vkeys()?.values().length ?? 0) === 0 && (witnesses.bootstraps()?.values().length ?? 0) === 0,
    "Bootstrap must carry no signatures");
  check(JSON.stringify(refs(body.inputs())) === JSON.stringify([refKey(seed.ref)]) &&
    JSON.stringify(refs(body.collateral())) === JSON.stringify([refKey(collateral.ref)]) &&
    refs(body.referenceInputs()).length === 0, "Unexpected bootstrap inputs");
  check(body.networkId() === TESTNET &&
    body.validityStartInterval() === chain.tip.slot && body.ttl() === chain.tip.slot + VALIDITY_SLOTS &&
    !body.certs() && !body.withdrawals() && !body.votingProcedures() && !body.proposalProcedures() &&
    !body.donation() && !body.update(), "Unexpected transaction actions or validity");
  check(JSON.stringify(body.requiredSigners()?.values().map(h => h.toCore()).sort()) === JSON.stringify(ctx.requiredSigners),
    "Unexpected required signer set");
  const scripts = witnesses.plutusV3Scripts()?.values() ?? [];
  check(scripts.length === 1 && scripts[0]?.rawBytes() === ctx.scripts.mint.single &&
    scripts[0]?.hash() === ctx.scripts.mint.hash && !witnesses.plutusV1Scripts() && !witnesses.plutusV2Scripts() &&
    !witnesses.nativeScripts() && !witnesses.plutusData(), "Unexpected script/datum witnesses");
  const r = witnesses.redeemers()?.values() ?? [];
  check(r.length === 1 && r[0]?.tag() === RedeemerTag.Mint && r[0].index() === 0n &&
    r[0].data().toCbor() === ctx.redeemer && r[0].exUnits().mem() === BigInt(budget.mem) &&
    r[0].exUnits().steps() === BigInt(budget.steps) && body.scriptDataHash(), "Unexpected bootstrap redeemer");
  check(body.mint()?.size === 1 && body.mint()?.get(AssetId(ctx.unit)) === 1n, "Unexpected minted assets");
  const outputs = body.outputs();
  const [state, change] = outputs;
  check(outputs.length === 2 && state && change && state.address().toBech32() === ctx.scripts.registry.address &&
    state.amount().coin() === ctx.minimum && state.amount().multiasset()?.size === 1 &&
    state.amount().multiasset()?.get(AssetId(ctx.unit)) === 1n &&
    state.datum()?.asInlineData()?.toCbor() === ctx.datum && !state.scriptRef() &&
    change.address().toBech32() === seed.address && !change.amount().multiasset()?.size &&
    !change.datum() && !change.scriptRef() && change.amount().coin() + state.amount().coin() + fee === seed.lovelace,
  "Unexpected registry state or change output");
  const locked = ceil(fee * BigInt(chain.parameters.collateralPercent), 100n);
  const returned = body.collateralReturn();
  check(body.totalCollateral() === locked && returned?.address().toBech32() === collateral.address &&
    returned.amount().coin() + locked === collateral.lovelace && !returned.amount().multiasset()?.size &&
    !returned.datum() && !returned.scriptRef(), "Unexpected collateral return");
  check(outputs.every(output => output.amount().coin() >=
    (160n + BigInt(output.toCbor().length / 2)) * BigInt(chain.parameters.coinsPerByte)) &&
    returned.amount().coin() >= (160n + BigInt(returned.toCbor().length / 2)) * BigInt(chain.parameters.coinsPerByte) &&
    state.amount().toCbor().length / 2 <= chain.parameters.maxValueSize, "Output fails min ADA or value size checks");
  const estimatedSignedBytes = cbor.length / 2 + SIGNING_SIZE_RESERVE;
  check(body.fee() === fee && fee >= minimumFee(cbor, chain.parameters, budget) &&
    estimatedSignedBytes <= chain.parameters.maxTxSize, "Insufficient fee or transaction exceeds size limit");
  return { unsignedCborSha256: digest(Buffer.from(cbor, "hex")), bodyHash: body.hash().toString(),
    unsignedBytes: cbor.length / 2, estimatedSignedBytes, fee: fee.toString(),
    registryLovelace: ctx.minimum.toString(), changeLovelace: change.amount().coin().toString(),
    collateralLovelaceAtRisk: locked.toString(), collateralReturn: returned.amount().coin().toString() };
}

async function evaluateLocal(ctx: Context, cbor: string): Promise<Execution> {
  const { seed, collateral, chain } = ctx.input;
  const unavailable = async (): Promise<never> => { throw new Error("Bootstrap evaluator encountered an unresolved input"); };
  const local = new OfflineEvaluatorScalus({
    fetchAccountInfo: unavailable, fetchAddressUTxOs: unavailable, fetchAddressTxs: unavailable,
    fetchAssetAddresses: unavailable, fetchAssetMetadata: unavailable, fetchBlockInfo: unavailable,
    fetchCollectionAssets: unavailable, fetchProtocolParameters: unavailable, fetchCostModels: unavailable,
    fetchTxInfo: unavailable, fetchUTxOs: unavailable, fetchGovernanceProposal: unavailable, get: unavailable,
  }, "preprod", undefined, chain.parameters.costModels);
  const utxos: MeshUtxo = [seed, collateral].map(u => ({
    input: u.ref, output: { address: u.address, amount: [money(u.lovelace)] },
  }));
  const results = await local.evaluateTx(cbor, utxos);
  check(results.length === 1 && results[0]?.tag === "MINT" && results[0]?.index === 0, "Unexpected local execution result");
  return results[0].budget;
}

export async function buildUnsignedBootstrap(input: BootstrapRequest) {
  const ctx = prepare(input);
  const p = input.chain.parameters;
  let fee = BigInt(p.feeFixed);
  let budget = { mem: p.maxMemory, steps: p.maxSteps };
  for (let iteration = 0; iteration < 8; iteration++) {
    const cbor = serialize(ctx, fee, budget);
    const used = await evaluateLocal(ctx, cbor);
    check(Number.isSafeInteger(used.mem) && used.mem > 0 && Number.isSafeInteger(used.steps) && used.steps > 0,
      "Invalid local execution units");
    const required = { mem: Math.ceil(used.mem * 1.1), steps: Math.ceil(used.steps * 1.1) };
    check(required.mem <= p.maxMemory && required.steps <= p.maxSteps, "Bootstrap exceeds maximum execution budget");
    const nextFee = minimumFee(cbor, p, required);
    if (fee >= nextFee && budget.mem === required.mem && budget.steps === required.steps) {
      return { cbor, ...inspect(ctx, cbor, fee, budget), localExecution: used, budget,
        registryAddress: ctx.scripts.registry.address, registryScriptHash: ctx.scripts.registry.hash,
        policyId: ctx.scripts.mint.hash, assetName: ctx.scripts.assetName,
        requiredSigners: ctx.requiredSigners, datumCbor: ctx.datum,
        enrollmentDigest: ctx.expectedDigest, parametersSha256: input.chain.parametersSha256 };
    }
    fee = nextFee;
    budget = required;
  }
  throw new Error("Unsigned bootstrap fee and budget did not stabilize");
}
