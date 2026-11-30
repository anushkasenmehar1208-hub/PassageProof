import { strict as assert } from "node:assert";
import { createPrivateKey, generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CredentialType, Ed25519KeyHashHex, EnterpriseAddress, deserializeTx, blake2b, HexBlob } from "@meshsdk/core-cst";
import { applyLifecycleBootstrap, applyLifecycleDocument, buildUnsignedLifecycleBootstrap } from "../src/cardano/lifecycle-bootstrap.js";
import { enrollmentDigest, buildUnsignedRegistrySpend, buildUnsignedMint, buildUnsignedRevisionSpend, type BootstrapRequest } from "../src/cardano/bootstrap.js";
import { parseProtocolParameters, type ChainOutput } from "../src/cardano/preprod.js";
import { decodeRegistryDatum, decodeDocumentDatum, encodeRegistryDatum, encodeDocumentDatum, encodeRedeemer, type RegistryDatum, type DocumentDatum } from "../src/state-codec.js";
import { getUtxoMinLovelace } from "@meshsdk/transaction";
import { buildSyntheticFixture } from "../src/cardano/phase3-demo.js";
import { computeEnrollmentDigest, computeHeaderDigest } from "../src/cardano/lifecycle.js";
import { prepareSuccessor } from "../src/cardano/revision-state.js";
import { sha256 } from "../src/encoding.js";
import { authenticateRegistryHistory } from "../src/cardano/registry-history.js";
import { attachReviewedPaymentWitnesses, rawTransactionParts } from "../src/cardano/payment-witnesses.js";
import { signDigest, rawPublicKey } from "../src/signature.js";

const bp = readFileSync("evidence/p3.1/plutus-templates.json");
const evidence = JSON.parse(readFileSync("evidence/p3.1/lifecycle-artifacts.json", "utf8"));
const paramsBytes = readFileSync("evidence/p2.2/preprod-protocol-parameters.json");
const params = parseProtocolParameters(JSON.parse(paramsBytes.toString("utf8")));
const fixture = JSON.parse(readFileSync("packages/protocol/test/fixtures/protocol-v1.json","utf8"));
const deployment = "42".repeat(32);
const governance = "41".repeat(28);
const seed = { txHash: "52".repeat(32), outputIndex: 0 };
const documentSeed = { txHash: "53".repeat(32), outputIndex: 0 };
const collateral = { txHash: "54".repeat(32), outputIndex: 1 };
const settings = { deploymentId: deployment, governancePaymentKeyHash: governance,
  issuerPaymentKeyHash: fixture.enrollment.input.newTransactionKeyHash as string,
  issuerPublicKey: fixture.enrollment.input.newDocumentPublicKey as string };
// Public RFC 8032 fixture only; not a live or funded key.
const pubFixtureSeed = "9d61b19deffd5a60ba844af492ec2cc4" + "4449c5697b326919703bac031cae7f60";
const key = createPrivateKey({ key: Buffer.from("302e020100300506032b657004220420" + pubFixtureSeed, "hex"), format: "der", type: "pkcs8" });
const s = applyLifecycleBootstrap(bp, seed, deployment, governance);
function output(ref: typeof seed, amount: bigint, signer: string): ChainOutput {
  return { ref, address: EnterpriseAddress.fromCredentials(0, { hash: Ed25519KeyHashHex(signer), type: CredentialType.KeyHash }).toAddress().toBech32().toString(),
    lovelace: amount, height: 970, spent: false, assets: [], hasDatum: false, hasReferenceScript: false };
}
const request = (): BootstrapRequest => ({
  chain: { tip: { hash: "71".repeat(32), epoch: 326, height: 1000, slot: 139288278, time: 1794971478 },
    parameters: params, parametersSha256: sha256(paramsBytes).toString("hex") },
  blueprint: bp, seed: output(seed, 25000000n, settings.issuerPaymentKeyHash),
  collateral: output(collateral, 10000000n, governance),
  settings: { ...settings, enrollmentProof: signDigest(enrollmentDigest(s, settings), key).toString("hex") },
});
test("P3 Mesh application reproduces all four independent Aiken/Python artifacts", () => {
  const d = applyLifecycleDocument(bp, seed, documentSeed, deployment, governance);
  for (const [i, a] of [s.registry, s.mint, d.state, d.mint].entries()) {
    assert.equal(a.hash, evidence.instances[i].scriptHash);
    assert.equal(a.single, evidence.instances[i].appliedScriptCborHex);
  }
  assert.equal(s.assetName, evidence.instances[1].assetName);
  assert.equal(d.name, evidence.instances[3].assetName);
  assert.notEqual(s.registry.hash, evidence.pilotRegistryHashForSameParameters);
  assert.notEqual(d.state.hash, evidence.pilotDocumentHashForSameParameters);
  assert.throws(() => applyLifecycleDocument(bp, seed, seed, deployment, governance), /seeds must differ/);
  assert.throws(() => applyLifecycleBootstrap(Buffer.concat([bp, Buffer.of(0)]), seed, deployment, governance), /Unpinned/);
});
test("P3 synthetic unsigned bootstrap executes with new registry address, exact output and no payment witnesses", async () => {
  const r = await buildUnsignedLifecycleBootstrap(request());
  const tx = deserializeTx(r.cbor);
  assert.equal(r.registryScriptHash, s.registry.hash);
  assert.equal(r.policyId, s.mint.hash);
  assert.equal(decodeRegistryDatum(Buffer.from(r.datumCbor, "hex")).keyEpoch, 0n);
  assert.equal(tx.witnessSet().vkeys()?.values().length ?? 0, 0);
  assert.equal(tx.body().outputs()[0]?.address().toBech32(), s.registry.address);
  assert(r.localExecution.mem <= r.budget.mem && r.localExecution.steps <= r.budget.steps);
  assert(r.estimatedSignedBytes <= params.maxTxSize);
  assert.deepEqual(r, await buildUnsignedLifecycleBootstrap(request()));
  console.log(JSON.stringify({ scope: "SYNTHETIC_LOCAL_NOT_DEPLOYED", bodyHash: r.bodyHash, unsignedBytes: r.unsignedBytes,
    estimatedSignedBytes: r.estimatedSignedBytes, fee: r.fee, localExecution: r.localExecution, budget: r.budget }));
});
test("P3 unsigned bootstrap rejects reused P2 blueprint, bad proof, and invalid funding", async () => {
  const r = request();
  await assert.rejects(buildUnsignedLifecycleBootstrap({ ...r, blueprint: readFileSync("evidence/p2.1/plutus-templates.json") }), /Unpinned/);
  await assert.rejects(buildUnsignedLifecycleBootstrap({ ...r, settings: { ...r.settings, enrollmentProof: "00".repeat(64) } }), /enrollment proof/);
  await assert.rejects(buildUnsignedLifecycleBootstrap({ ...r, seed: { ...r.seed, spent: true } }), /spent/);
});

test("P3 compiled lifecycle scripts execute full synthetic unsigned issue, revision, recovery and withdrawals", async () => {
  const req = request();
  const root = await buildUnsignedLifecycleBootstrap(req);
  const docScripts = applyLifecycleDocument(bp, seed, documentSeed, deployment, governance);
  const registryUnit = s.mint.hash + s.assetName;
  const documentUnit = docScripts.mint.hash + docScripts.name;
  const validity = { startSlot: req.chain.tip.slot, expirySlotExclusive: req.chain.tip.slot + 600 };
  const minState = (address: string, unit: string, datum: string, floor = 0n) => {
    const minimum = getUtxoMinLovelace({ address, amount: [{unit:"lovelace",quantity:"0"},{unit,quantity:"1"}], plutusData: datum }, params.coinsPerByte);
    return minimum > floor ? minimum : floor;
  };
  const state = (refHash: string, address: string, unit: string, lovelace: bigint): ChainOutput => ({
    ref: { txHash: refHash.repeat(32), outputIndex: 0 }, address, lovelace, height: 970, spent: false,
    assets: [{policy_id:unit.slice(0,56),asset_name:unit.slice(56),quantity:"1"}],hasDatum:true,hasReferenceScript:false,
  });
  const inputFor = (signer: string, other: string) => ({ chain:req.chain,
    seed:output({txHash:"61".repeat(32),outputIndex:0},25000000n,signer),
    collateral:output({txHash:"62".repeat(32),outputIndex:0},10000000n,other) });
  const results: Record<string, unknown> = {};
  const save = (label: string, x: {unsignedBytes:number;fee:string;localExecution:unknown}) => {
    results[label] = {unsignedBytes:x.unsignedBytes,fee:x.fee,execution:x.localExecution};
  };
  const initial = decodeRegistryDatum(Buffer.from(root.datumCbor,"hex"));
  const regOut = state("63",s.registry.address,registryUnit,BigInt(root.stateLovelace));
  const oldRegistry = {output:regOut,datum:root.datumCbor,unit:registryUnit};
  const registrySpend = async (label:string, prior:RegistryDatum, next:RegistryDatum, redeemer:string, signers:string[]) => {
    const priorCbor = encodeRegistryDatum(prior).toString("hex");
    const datum = encodeRegistryDatum(next).toString("hex");
    const minimum = minState(s.registry.address,registryUnit,datum,regOut.lovelace);
    const old = {...regOut,lovelace:minState(s.registry.address,registryUnit,priorCbor,regOut.lovelace)};
    const actualMin = minimum > old.lovelace ? minimum : old.lovelace;
    const tx = await buildUnsignedRegistrySpend({input:inputFor(governance,governance),state:s.registry,
      spend:{output:old,datum:priorCbor},datum,redeemer,unit:registryUnit,minimum:actualMin,requiredSigners:signers.sort(),validity});
    save(label,tx); return tx;
  };
  const suspended:RegistryDatum = {...initial,registryRevision:1n,status:"suspended"};
  await registrySpend("suspend",initial,suspended,encodeRedeemer("registry_state",{action:"suspend"}).toString("hex"),[governance]);
  const compromised:RegistryDatum = {...suspended,registryRevision:2n,unsafeThroughEpoch:0n};
  await registrySpend("compromise",suspended,compromised,encodeRedeemer("registry_state",{action:"markCompromised",throughEpoch:0n}).toString("hex"),[governance]);
  const newKey = buildSyntheticFixture().k1;
  const rotated:RegistryDatum = {...compromised,registryRevision:3n,keyEpoch:1n,documentPublicKey:newKey.pubHex,transactionKeyHash:newKey.walletHash};
  const proof = signDigest(computeEnrollmentDigest(1,deployment,s.mint.hash,s.assetName,1n,newKey.walletHash,newKey.pubHex),newKey.priv).toString("hex");
  await registrySpend("rotate",compromised,rotated,encodeRedeemer("registry_state",{action:"rotate",newKeyProof:proof}).toString("hex"),[governance,newKey.walletHash]);
  const resumed:RegistryDatum = {...rotated,registryRevision:4n,status:"active"};
  await registrySpend("resume",rotated,resumed,encodeRedeemer("registry_state",{action:"resume"}).toString("hex"),[governance]);
  const tombstone:RegistryDatum = {...resumed,registryRevision:5n,status:"revoked"};
  await registrySpend("revokeRegistry",resumed,tombstone,encodeRedeemer("registry_state",{action:"revoke"}).toString("hex"),[governance]);

  const issued:DocumentDatum = {schemaVersion:1n,deploymentId:deployment,registryPolicy:s.mint.hash,registryName:s.assetName,
    documentPolicy:docScripts.mint.hash,documentName:docScripts.name,revision:1n,commitment:"a1".repeat(32),
    previousHeaderDigest:"00".repeat(32),headerDigest:"00".repeat(32),keyEpoch:0n,status:"active"};
  issued.headerDigest = computeHeaderDigest(1,deployment,issued,"issue").toString("hex");
  const issueDatum = encodeDocumentDatum(issued).toString("hex");
  const issuer = settings.issuerPaymentKeyHash;
  const issueInput = {...inputFor(issuer,governance),seed:output(documentSeed,25000000n,issuer)};
  const mint = await buildUnsignedMint({input:issueInput,mint:docScripts.mint,state:docScripts.state,
    datum:issueDatum,unit:documentUnit,minimum:minState(docScripts.state.address,documentUnit,issueDatum),
    redeemer:encodeRedeemer("document_mint",{action:"issue",signature:signDigest(Buffer.from(issued.headerDigest,"hex"),key).toString("hex")}).toString("hex"),
    requiredSigners:[issuer,governance].sort(),reference:oldRegistry,validity});
  save("issue",mint);
  const docOut = state("64",docScripts.state.address,documentUnit,BigInt(mint.stateLovelace));
  const revised = prepareSuccessor(issued,"a2".repeat(32),0n);
  const revisedDatum = decodeDocumentDatum(Buffer.from(revised.datum,"hex"));
  const rev = await buildUnsignedRevisionSpend({input:inputFor(issuer,governance),state:docScripts.state,
    spend:{output:docOut,datum:issueDatum},reference:oldRegistry,datum:revised.datum,unit:documentUnit,
    minimum:minState(docScripts.state.address,documentUnit,revised.datum,docOut.lovelace),requiredSigners:[issuer,governance].sort(),
    redeemer:encodeRedeemer("document_state",{action:"revise",signature:signDigest(Buffer.from(revised.headerDigest,"hex"),key).toString("hex")}).toString("hex"),validity});
  save("revise",rev);
  const withdrawal = async (label:string,registry:RegistryDatum,by:string,prior:DocumentDatum,priorCbor:string,deposit:bigint) => {
    const next=encodeDocumentDatum({...prior,status:"revoked"}).toString("hex");
    const regCbor=encodeRegistryDatum(registry).toString("hex");
    const refState={output:state("65",s.registry.address,registryUnit,minState(s.registry.address,registryUnit,regCbor,regOut.lovelace)),datum:regCbor,unit:registryUnit};
    const r = await buildUnsignedRevisionSpend({input:inputFor(by,by),state:docScripts.state,
      spend:{output:{...docOut,lovelace:deposit},datum:priorCbor},reference:refState,datum:next,unit:documentUnit,
      minimum:minState(docScripts.state.address,documentUnit,next,deposit),requiredSigners:[by],
      redeemer:encodeRedeemer("document_state",{action:"revoke"}).toString("hex"),validity});
    save(label,r);
  };
  await withdrawal("issuerWithdrawal",initial,issuer,revisedDatum,revised.datum,BigInt(rev.stateLovelace));
  await withdrawal("governanceWithdrawalWhileSuspended",suspended,governance,issued,issueDatum,docOut.lovelace);
  console.log(JSON.stringify({scope:"SYNTHETIC_LOCAL_NOT_DEPLOYED",lifecycleExecution:results}));
});

test("payment witness assembly preserves exact tagged script and redeemer CBOR; rejects altered signatures", async () => {
  const gov = generateKeyPairSync("ed25519"), issuer = generateKeyPairSync("ed25519");
  const pub = [gov, issuer].map(k => rawPublicKey(k.publicKey).toString("hex"));
  const hashes = pub.map(k => blake2b.hash(HexBlob(k), 28));
  const req = request();
  const next = {...settings, governancePaymentKeyHash: hashes[0]!, issuerPaymentKeyHash: hashes[1]!};
  const scripts = applyLifecycleBootstrap(bp, seed, deployment, next.governancePaymentKeyHash);
  const candidate = await buildUnsignedLifecycleBootstrap({...req, settings: {...next, enrollmentProof: signDigest(enrollmentDigest(scripts,next),key).toString("hex")}, seed:output(seed,25000000n,next.issuerPaymentKeyHash),collateral:output(collateral,10000000n,next.governancePaymentKeyHash)});
  const ws = [gov,issuer].map((k,i)=>({publicKey:pub[i]!,signature:signDigest(Buffer.from(candidate.bodyHash,"hex"),k.privateKey).toString("hex")}));
  const signed=attachReviewedPaymentWitnesses(candidate.cbor,candidate.bodyHash,ws);
  const before=rawTransactionParts(candidate.cbor),after=rawTransactionParts(signed);
  assert.equal(after.body,before.body);
  assert(after.fields.get(0)?.startsWith("d90102"));
  after.fields.delete(0);assert.deepEqual(after.fields,before.fields);
  assert(signed.length/2<=candidate.estimatedSignedBytes);
  assert.throws(()=>attachReviewedPaymentWitnesses(candidate.cbor,candidate.bodyHash,[{...ws[0]!,signature:"00".repeat(64)},ws[1]!]));
  assert.throws(()=>attachReviewedPaymentWitnesses(candidate.cbor,candidate.bodyHash,[ws[0]!,ws[0]!]));
  assert.throws(()=>attachReviewedPaymentWitnesses(signed,candidate.bodyHash,ws));
  assert(before.fields.get(5)?.startsWith("a1"));
  assert(before.fields.get(7)?.startsWith("d90102"));
});

test("registry history authenticates signed bootstrap and suspension; fails closed on missing or changing evidence", async () => {
  const gov=generateKeyPairSync("ed25519"),issuer=generateKeyPairSync("ed25519");
  const pub=[gov,issuer].map(k=>rawPublicKey(k.publicKey).toString("hex"));
  const hashes=pub.map(k=>blake2b.hash(HexBlob(k),28));
  const req=request(), next={...settings,governancePaymentKeyHash:hashes[0]!,issuerPaymentKeyHash:hashes[1]!};
  const scripts=applyLifecycleBootstrap(bp,seed,deployment,next.governancePaymentKeyHash);
  const bootstrap=await buildUnsignedLifecycleBootstrap({...req,settings:{...next,enrollmentProof:signDigest(enrollmentDigest(scripts,next),key).toString("hex")},seed:output(seed,25000000n,next.issuerPaymentKeyHash),collateral:output(collateral,10000000n,next.governancePaymentKeyHash)});
  const sign=(hash:string,keys:typeof gov[])=>keys.map(k=>({publicKey:rawPublicKey(k.publicKey).toString("hex"),signature:signDigest(Buffer.from(hash,"hex"),k.privateKey).toString("hex")}));
  const bootSigned=attachReviewedPaymentWitnesses(bootstrap.cbor,bootstrap.bodyHash,sign(bootstrap.bodyHash,[gov,issuer]));
  const bootDatum=decodeRegistryDatum(Buffer.from(bootstrap.datumCbor,"hex"));
  const assets=[{policy_id:scripts.mint.hash,asset_name:scripts.assetName,quantity:"1"}];
  const bootOut={ref:{txHash:bootstrap.bodyHash,outputIndex:0},address:scripts.registry.address,lovelace:BigInt(bootstrap.stateLovelace),height:1000,spent:true,assets,hasDatum:true,hasReferenceScript:false};
  const nextDatum=encodeRegistryDatum({...bootDatum,registryRevision:1n,status:"suspended"}).toString("hex");
  const suspended=await buildUnsignedRegistrySpend({input:{chain:req.chain,seed:output({txHash:"67".repeat(32),outputIndex:0},25000000n,next.governancePaymentKeyHash),collateral:output(collateral,10000000n,next.governancePaymentKeyHash)},state:scripts.registry,spend:{output:{...bootOut,spent:false,height:970},datum:bootstrap.datumCbor},datum:nextDatum,redeemer:encodeRedeemer("registry_state",{action:"suspend"}).toString("hex"),unit:scripts.mint.hash+scripts.assetName,minimum:BigInt(bootstrap.stateLovelace),requiredSigners:[next.governancePaymentKeyHash],validity:{startSlot:req.chain.tip.slot,expirySlotExclusive:req.chain.tip.slot+600}});
  const suspendedSigned=attachReviewedPaymentWitnesses(suspended.cbor,suspended.bodyHash,sign(suspended.bodyHash,[gov]));
  const slot=req.chain.tip.slot+10,tip={hash:"7a".repeat(32),height:1008,slot,time:1655683200+slot};
  const root={deploymentId:deployment,governanceKeyHash:next.governancePaymentKeyHash,seed};
  const current={...bootOut,ref:{txHash:suspended.bodyHash,outputIndex:0},height:1001,spent:false,lovelace:BigInt(suspended.stateLovelace),inlineDatum:nextDatum,datumHash:blake2b.hash(HexBlob(nextDatum),32)};
  const history=new Map([[bootstrap.bodyHash,{hash:bootstrap.bodyHash,block:"7b".repeat(32),height:1000,slot:slot-8,depth:8,cbor:bootSigned,validContract:true,policy:scripts.mint.hash}],[suspended.bodyHash,{hash:suspended.bodyHash,block:"7c".repeat(32),height:1001,slot:slot-6,depth:7,cbor:suspendedSigned,validContract:true,policy:scripts.registry.hash}]]);
  const reader={verificationTip:async()=>tip,assetOutputs:async()=>[current],scriptHistory:async(h:string)=>{const item=history.get(h);if(!item)throw Error("missing");return item;},utxo:async()=>bootOut};
  const clock=()=>tip.time*1000;
  const result=await authenticateRegistryHistory(reader,bp,root,clock);
  assert.equal(result.result,"AUTHENTICATED",JSON.stringify(result.result==="AUTHENTICATED"?{}:result));
  if(result.result==="AUTHENTICATED"){assert.equal(result.analysis.current.status,"suspended");assert.equal(result.lineage.length,2);}
  assert.equal((await authenticateRegistryHistory({...reader,assetOutputs:async()=>[]},bp,root,clock)).result,"UNKNOWN");
  assert.equal((await authenticateRegistryHistory({...reader,scriptHistory:async()=>{throw Error("missing");}},bp,root,clock)).result,"UNKNOWN");
  assert.equal((await authenticateRegistryHistory({...reader,utxo:async()=>({...bootOut,lovelace:1n})},bp,root,clock)).result,"UNKNOWN");
  let reads=0;
  assert.equal((await authenticateRegistryHistory({...reader,verificationTip:async()=>({...tip,hash:++reads===1?tip.hash:"7d".repeat(32)})},bp,root,clock)).result,"UNKNOWN");
  assert.equal((await authenticateRegistryHistory(reader,bp,root,()=>clock()+121000)).result,"UNKNOWN");
});
