// Read-only finalized Preview state reader. No wallet, keys, signing or submission.
import {ApiPromise,WsProvider} from '@polkadot/api';
import '@midnightntwrk/wallet-sdk-node-client';
import {buildPreviewConfig} from './preview-config.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as L from '@midnightntwrk/ledger-v9';
import * as C from '@midnight-ntwrk/compact-runtime';
import {ledger} from './generated/contract/index.js';
const hex=x=>Buffer.from(x).toString('hex');
const hash=x=>createHash('sha256').update(x).digest('hex');
const valid=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)&&!/^0+$/.test(x);
const names=['register','proveWithinAgreedCap','revoke'];
export function inspectState(state,{issuerHash,recordId,challenge}={}){
 if(!valid(issuerHash)||[recordId,challenge].some(x=>x!==undefined&&!valid(x)))throw Error('Invalid expected identity');
 const operations=state.operations().map(n=>typeof n==='string'?n:Buffer.from(n).toString('utf8')).sort();
 if(JSON.stringify(operations)!==JSON.stringify([...names].sort()))throw Error('Unexpected contract operations');
 const maintenance=state.maintenanceAuthority;
 // The compiled constructor has an empty committee, threshold 1, counter 0.
 // Reject changeable or previously changed rules, even if current keys match.
 if(maintenance.committee.length!==0||maintenance.threshold!==1||maintenance.counter!==0n)throw Error('Unexpected maintenance authority');
 for(const name of names){const expected=readFileSync(new URL(`generated/keys/${name}.verifier`,import.meta.url));const operation=state.operation(name);if(!operation||hash(operation.verifierKey)!==hash(expected))throw Error('Verifier key mismatch');}
 const view=ledger(C.ContractState.deserialize(state.serialize()).data);
 if(hex(view.issuerHash)!==issuerHash)throw Error('Issuer mismatch');
 let record=null,challengeRecord=null;
 if(recordId&&view.records.member(Buffer.from(recordId,'hex'))){const r=view.records.lookup(Buffer.from(recordId,'hex'));record={cardanoLink:hex(r.cardanoLink),currency:String(r.currency),cap:String(r.cap),feeCommitment:hex(r.feeCommitment),active:r.active};}
 if(challenge&&view.consumedChallenges.member(Buffer.from(challenge,'hex')))challengeRecord=hex(view.consumedChallenges.lookup(Buffer.from(challenge,'hex')));
 return {issuerHash,verifierKeysMatch:true,immutableOperations:true,record,challengeRecord,recordCount:String(view.records.size()),consumedChallengeCount:String(view.consumedChallenges.size())};
}
export async function readFinalizedPreview({contract,issuerHash,recordId,challenge}){
 if(![contract,issuerHash].every(valid)||[recordId,challenge].some(x=>x!==undefined&&!valid(x)))throw Error('Invalid public identifiers');
 const cfg=buildPreviewConfig(),p=new WsProvider(cfg.endpoints.node.replace(/^http/,'ws')+'/');
 try{const api=await ApiPromise.create({provider:p,noInitWarn:true});const head=await api.rpc.chain.getFinalizedHead();const at=await api.at(head);
 const network=await at.call.midnightRuntimeApi.getNetworkId();const networkBytes=Buffer.from(network.toU8a(true));if(!networkBytes.equals(Buffer.from('preview'))&&!networkBytes.equals(Buffer.from([28,...Buffer.from('preview')])))throw Error('Wrong network');
 const result=await at.call.midnightRuntimeApi.getContractState('0x'+contract);const observedAt=Date.now();const block={network:'preview',contract,observedAt,blockHash:head.toHex(),blockHeight:(await api.rpc.chain.getHeader(head)).number.toString(),source:'official finalized RPC',proofTransactionConfirmed:false};
 if(result.isErr){if(String(result.asErr)==='ContractNotPresent')return {...block,status:'CONTRACT_NOT_PRESENT'};throw Error('Contract state RPC failed');}
 if(!result.isOk)throw Error('Unexpected RPC state response');
 const state=L.ContractState.deserialize(result.asOk.toU8a(true));return {...block,status:'STATE_READ',...inspectState(state,{issuerHash,recordId,challenge})};
 }finally{await p.disconnect();}
}
