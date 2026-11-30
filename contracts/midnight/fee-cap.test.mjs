import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import * as rt from "@midnight-ntwrk/compact-runtime";
import {Contract,ledger} from "./generated/contract/index.js";

const bytes=()=>new Uint8Array(randomBytes(32));
const domain=new Uint8Array(32);
domain.set(new TextEncoder().encode("PassageProof:fee-admin:v1"));
const type=new rt.CompactTypeVector(2,new rt.CompactTypeBytes(32));
const wallet={bytes:new Uint8Array(32)};
const addr=rt.dummyContractAddress();
async function fixture(){
 const secret=bytes(),opening=bytes(),id=bytes(),link=bytes(),nonce=bytes();
 const ps={secret,opening,amount:98765n};
 const contract=new Contract({
  adminSecret:({privateState:s})=>[s,s.secret],
  feeAmount:({privateState:s})=>[s,s.amount],
  feeOpening:({privateState:s})=>[s,s.opening]
 });
 const authority=rt.persistentHash(type,[domain,secret]);
 const initial=await contract.initialState(rt.createConstructorContext(ps,wallet),authority);
 let state=initial.currentContractState.data;
 async function call(name,args,privateState=ps){
  const ctx=rt.createCircuitContext({circuitId:name,contractAddress:addr,coinPublicKeyOrZswapState:wallet,contractState:state,privateState});
  const r=await contract.circuits[name](ctx,...args);
  state=r.context.callContext.currentQueryContext.state;
  return r;
 }
 return {call,ps,id,link,nonce,view:()=>ledger(state)};
}
test("official compiled runtime: register, below/equal cap proof, global replay and terminal revoke",async()=>{
 const f=await fixture();
 await f.call("register",[f.id,f.link,1n,98765n]);
 const r=f.view().records.lookup(f.id);
 assert.equal(r.cap,98765n);assert.equal(r.active,true);
 assert.deepEqual(Object.keys(r).sort(),["active","cap","cardanoLink","currency","feeCommitment"]);
 await f.call("proveWithinAgreedCap",[f.id,f.nonce]);
 assert.deepEqual(f.view().consumedChallenges.lookup(f.nonce),f.id);
 await assert.rejects(f.call("proveWithinAgreedCap",[f.id,f.nonce]),/Challenge already consumed/);
 const other=bytes();
 await f.call("register",[other,f.link,1n,100000n]);
 await assert.rejects(f.call("proveWithinAgreedCap",[other,f.nonce]),/Challenge already consumed/);
 await f.call("proveWithinAgreedCap",[other,bytes()]);
 await f.call("revoke",[f.id]);
 assert.equal(f.view().records.lookup(f.id).active,false);
 await assert.rejects(f.call("proveWithinAgreedCap",[f.id,bytes()]),/Record revoked/);
 await assert.rejects(f.call("register",[f.id,f.link,1n,99999n]),/Record already registered/);
});
test("official compiled runtime: wrong opening/amount, unauthorized and over-cap",async()=>{
 const f=await fixture();
 await assert.rejects(f.call("register",[f.id,f.link,1n,100000n],{...f.ps,secret:bytes()}),/Issuer authorization failed/);
 await f.call("register",[f.id,f.link,1n,90000n]);
 await assert.rejects(f.call("proveWithinAgreedCap",[f.id,bytes()]),/Fee exceeds agreed cap/);
 await assert.rejects(f.call("proveWithinAgreedCap",[f.id,bytes()],{...f.ps,opening:bytes()}),/Opening mismatch/);
 await assert.rejects(f.call("proveWithinAgreedCap",[f.id,bytes()],{...f.ps,amount:100n}),/Opening mismatch/);
 await assert.rejects(f.call("revoke",[f.id],{...f.ps,secret:bytes()}),/Issuer authorization failed/);
 assert.equal(f.view().records.lookup(f.id).active,true);
});
test("official compiled runtime: unsupported currency, excessive amounts and missing fields",async()=>{
 const f=await fixture();
 await assert.rejects(f.call("register",[f.id,f.link,8n,100000n]),/Unsupported currency/);
 await assert.rejects(f.call("register",[f.id,f.link,1n,1000000000001n]),/Cap out of bounds/);
 await assert.rejects(f.call("register",[f.id,f.link,1n,100000n],{...f.ps,amount:1000000000001n}),/Fee out of bounds/);
 await assert.rejects(f.call("register",[f.id,f.link,1n,100000n],{...f.ps,opening:new Uint8Array(32)}),/Missing opening/);
 await assert.rejects(f.call("register",[new Uint8Array(32),f.link,1n,100000n]),/Invalid record/);
 await assert.rejects(f.call("proveWithinAgreedCap",[f.id,bytes()]),/Unknown record/);
 assert.equal(f.view().records.size(),0n);
});
