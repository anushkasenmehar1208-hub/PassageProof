import {randomBytes} from "node:crypto";
import * as rt from "@midnight-ntwrk/compact-runtime";
import {Contract,ledger} from "./generated/contract/index.js";
const bytes=()=>new Uint8Array(randomBytes(32));
const domain=new Uint8Array(32);
domain.set(new TextEncoder().encode("PassageProof:fee-admin:v1"));
const type=new rt.CompactTypeVector(2,new rt.CompactTypeBytes(32));
const wallet={bytes:new Uint8Array(32)};
const addr=rt.dummyContractAddress();
export async function fixture(){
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
