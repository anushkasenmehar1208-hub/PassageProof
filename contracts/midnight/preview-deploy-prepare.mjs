#!/usr/bin/env node
// Unsigned deployment preparation only. Never signs or submits.
import {createHash,hkdfSync,randomBytes} from "node:crypto";
import {resolve} from "node:path";
import {WebSocket} from "ws";
globalThis.WebSocket=WebSocket;
import {DustWallet,ShieldedWallet,UnshieldedWallet,WalletFacade,WalletSeeds,PublicKey,createKeystore,InMemoryTransactionHistoryStorage,WalletEntrySchema,mergeWalletEntries,DustAddress} from "@midnightntwrk/wallet-sdk";
import * as L from "@midnightntwrk/ledger-v9";
import * as runtime from "@midnight-ntwrk/compact-runtime";
import {Contract} from "./generated/contract/index.js";
import {readFileSync,writeFileSync,lstatSync} from "node:fs";
import assert from "node:assert/strict";
import {buildPreviewConfig} from "./preview-config.mjs";
import {PREVIEW_WALLET_PROFILE,readKeychainSeed} from "./wallet-keychain-lib.mjs";
import {deriveCheckpointKey,loadCheckpoint,saveCheckpoint} from "./preview-sync-checkpoint.mjs";
const path=resolve("../../.toolchains/p6-preview-dust/checkpoint.enc");
const seed=readKeychainSeed(PREVIEW_WALLET_PROFILE);
const salt=randomBytes(32);
const admin=Buffer.from(hkdfSync("sha256",seed,salt,Buffer.from("PassageProof/preview/fee-cap/issuer/v1"),32));
const key=deriveCheckpointKey(seed),seeds=WalletSeeds.fromMasterSeed(seed);seed.fill(0);
const config=buildPreviewConfig();
if(config.networkId!=="preview")throw Error("Preview only");
const store=createKeystore({kind:"schnorr",secret:seeds.unshielded},config.networkId);
const hash=x=>createHash("sha256").update(String(x)).digest("hex");
const walletFingerprint=hash(store.getBech32Address().asString());
const cursor=(p)=>String(p.appliedIndex??p.appliedId??0n);
const counters=s=>({shielded:cursor(s.shielded.progress),unshielded:cursor(s.unshielded.progress),dust:cursor(s.dust.progress)});
const progress=(event,fields)=>console.log(JSON.stringify({event,at:new Date().toISOString(),...fields}));
let wallet,sub,timer;
try{
  const saved=loadCheckpoint(path,key,walletFingerprint);
  progress("start",{restored:!!saved,cursors:saved?.cursors??null,readOnly:true});
  const configuration={networkId:config.networkId,indexerClientConnection:{indexerHttpUrl:config.endpoints.indexer,indexerWsUrl:config.endpoints.indexerWebSocket},provingServerUrl:new URL(config.endpoints.proofServer),relayURL:new URL(config.endpoints.node.replace(/^http/u,"ws")),txHistoryStorage:new InMemoryTransactionHistoryStorage(WalletEntrySchema,mergeWalletEntries),costParameters:{additionalFeeOverhead:300000000000000n,feeBlocksMargin:5}};
  wallet=await WalletFacade.init({configuration,
    shielded:c=>saved?ShieldedWallet(c).restore(saved.snapshots.shielded):ShieldedWallet(c).startWithSeed(seeds.shielded),
    unshielded:c=>saved?UnshieldedWallet(c).restore(saved.snapshots.unshielded):UnshieldedWallet(c).startWithPublicKey(PublicKey.fromKeyStore(store)),
    dust:c=>saved?DustWallet(c).restore(saved.snapshots.dust):DustWallet(c).startWithSeed(seeds.dust)});
  await wallet.start(seeds);
  const state=await Promise.race([wallet.waitForSyncedState(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Wallet sync timeout")),120000)})]);clearTimeout(timer);
  assert(state.isSynced);assert.equal(state.activeProtocolVersion,2001100n);
  assert.equal(state.unshielded.balances[L.unshieldedToken().raw],5000000000n);
  assert.equal(state.unshielded.availableCoins.filter(c=>c.meta.registeredForDustGeneration===true).length,1);
  const dust=state.dust.balance(new Date());assert(dust>0n);
  const domain=new Uint8Array(32);domain.set(new TextEncoder().encode("PassageProof:fee-admin:v1"));
  const authority=runtime.persistentHash(new runtime.CompactTypeVector(2,new runtime.CompactTypeBytes(32)),[domain,admin]);
  const contract=new Contract({adminSecret:()=>{throw Error("Unexpected witness")},feeAmount:()=>{throw Error("Unexpected witness")},feeOpening:()=>{throw Error("Unexpected witness")}});
  const initial=await contract.initialState(runtime.createConstructorContext(undefined,{bytes:new Uint8Array(32)}),authority);
  const cs=L.ContractState.deserialize(initial.currentContractState.serialize());
  const keys={};for(const name of ["register","proveWithinAgreedCap","revoke"]){const bytes=readFileSync(`generated/keys/${name}.verifier`);assert(bytes.length>0);const op=new L.ContractOperation();op.verifierKey=bytes;cs.setOperation(name,op);keys[name]=createHash("sha256").update(bytes).digest("hex");}
  const deploy=new L.ContractDeploy(cs),ttl=new Date(Math.floor(Date.now()/1000)*1000+600000);
  const raw=L.Transaction.fromParts("preview",undefined,undefined,L.Intent.new(ttl).addDeploy(deploy));
  const wire=Buffer.from(raw.serialize());const decoded=L.Transaction.deserialize("signature","pre-proof","pre-binding",wire);assert(Buffer.from(decoded.serialize()).equals(wire));assert(!wire.includes(admin));
  const {WalletTransaction}=await import("@midnightntwrk/wallet-sdk");const handle=WalletTransaction.adopt("Unproven",raw,state.activeProtocolVersion);
  await wallet.validateTransaction(handle,{flags:{enforceBalancing:false,verifySignatures:false,enforceLimits:false}});
  const estimate=await wallet.estimateTransactionFee(handle,{ttl});assert(estimate>0n&&estimate<dust,"Fee estimate exceeds available DUST");
  const out=resolve("../../.toolchains/p6-preview-dust/deploy-preparation.json");const st=lstatSync(resolve("../../.toolchains/p6-preview-dust"));assert(st.isDirectory()&&!st.isSymbolicLink()&&(st.mode&0o077)===0);
  const result={network:"preview",stage:"unsigned-unbalanced-deploy",contractAddress:deploy.address,authorityHash:Buffer.from(authority).toString("hex"),adminDerivationSalt:salt.toString("hex"),verifierKeyHashes:keys,wireSha256:createHash("sha256").update(wire).digest("hex"),bytes:wire.length,expiry:ttl.toISOString(),estimatedFeeRaw:String(estimate),availableDustRaw:String(dust),signed:false,submitted:false};
  writeFileSync(out,JSON.stringify({...result,transaction:wire.toString("hex")},null,2)+"\n",{mode:0o600,flag:"wx"});console.log(JSON.stringify(result));
}finally{clearTimeout(timer);sub?.unsubscribe();try{if(wallet)await wallet.stop()}finally{admin.fill(0);key.fill(0);seeds.shielded.fill(0);seeds.unshielded.fill(0);seeds.dust.fill(0)}}
