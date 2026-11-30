import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {Zkir,prove,check} from "@midnightntwrk/zkir-v3";
import {proofDataIntoSerializedPreimage} from "@midnight-ntwrk/compact-runtime";
import {fixture} from "./synthetic-fixture.mjs";
import assert from "node:assert/strict";
const f=await fixture();
await f.call("register",[f.id,f.link,1n,100000n]);
const result=await f.call("proveWithinAgreedCap",[f.id,f.nonce]);
const trace=result.context.callProofDataTrace;
assert.equal(trace.length,1);
const c=trace[0],name=c.circuitId;
assert.equal(name,"proveWithinAgreedCap");
const keyMaterial={
 proverKey:readFileSync("generated/keys/"+name+".prover"),
 verifierKey:readFileSync("generated/keys/"+name+".verifier"),
 ir:readFileSync("generated/zkir/"+name+".bzkir")
};
assert.equal(Zkir.deserialize(keyMaterial.ir).getK(),13);
const params=readFileSync("../../.toolchains/midnight-0.36.1/srs/bls_midnight_2p13");
assert.equal(createHash("sha256").update(params).digest("hex"),"d3324910969c4cc54143b8045b649e5c3a4bd5fb7b8f85fe1b770f640ce1c803");
const provider={lookupKey:async key=>key===name?keyMaterial:undefined,getParams:async k=>{assert.equal(k,13);return params}};
const preimage=proofDataIntoSerializedPreimage(c.input,c.output,c.publicTranscript,c.privateTranscriptOutputs,name);
const t=performance.now();
try{
 await check(preimage,provider);
 const checkMs=Math.round(performance.now()-t),start=performance.now();
 const proof=await prove(preimage,provider);
 const elapsedMs=Math.round(performance.now()-start);
 // The ZKIR prover returns raw v5 proof bytes, not the Ledger 9 versioned transaction wrapper.
 assert(Buffer.from(proof).subarray(0,19).toString("ascii").startsWith("midnight:proof[v5]:"));
 assert(proof.length>100);
 assert(!Buffer.from(proof).includes(Buffer.from(f.ps.opening)));
 assert(!Buffer.from(proof).includes(Buffer.from(f.ps.secret)));
 console.log(JSON.stringify({scope:"LOCAL_GENUINE_PROOF_GENERATION_NOT_CHAIN_VERIFIED",checkMs,elapsedMs,proofBytes:proof.length,proofSha256:createHash("sha256").update(proof).digest("hex"),publicParamsK:13,rawProofFormat:"midnight:proof[v5]",ledgerWrapperAndIndependentVerification:"NOT_TESTED",privateOpeningAndSecretNotFoundInProof:true}));
}finally{preimage.fill(0);f.ps.secret.fill(0);f.ps.opening.fill(0);}
