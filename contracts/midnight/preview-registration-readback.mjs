#!/usr/bin/env node
// Read-only wallet synchronization. No transaction construction, signing or submission.
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {WebSocket} from "ws";
globalThis.WebSocket=WebSocket;
import {DustWallet,ShieldedWallet,UnshieldedWallet,WalletFacade,WalletSeeds,PublicKey,createKeystore,InMemoryTransactionHistoryStorage,WalletEntrySchema,mergeWalletEntries,DustAddress} from "@midnightntwrk/wallet-sdk";
import {unshieldedToken} from "@midnightntwrk/ledger-v9";
import {buildPreviewConfig} from "./preview-config.mjs";
import {PREVIEW_WALLET_PROFILE,readKeychainSeed} from "./wallet-keychain-lib.mjs";
import {deriveCheckpointKey,loadCheckpoint,saveCheckpoint} from "./preview-sync-checkpoint.mjs";
const path=resolve("../../.toolchains/p6-preview-dust/checkpoint.enc");
const seed=readKeychainSeed(PREVIEW_WALLET_PROFILE);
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
  let latest,lastSave=0,lastCursors=saved?.cursors??{shielded:"0",unshielded:"0",dust:"0"};
  function persist(s,force=false){
    const c=counters(s);
    if(Object.keys(c).some(k=>BigInt(c[k])<BigInt(lastCursors[k])))return;
    if(!force&&Date.now()-lastSave<45_000)return;
    if(!force&&Object.keys(c).every(k=>c[k]===lastCursors[k]))return;
    const snapshots={shielded:s.shielded.serialize(),unshielded:s.unshielded.serialize(),dust:s.dust.serialize()};
    saveCheckpoint(path,key,{version:1,network:"preview",sdk:"2.0.1",walletFingerprint,savedAt:Date.now(),snapshots,cursors:c});
    lastCursors=c;lastSave=Date.now();
    progress("checkpoint",{cursors:c,synced:s.isSynced});
  }
  const test=process.argv.includes("--checkpoint-only");
  const started=Date.now();
  let state=await new Promise((resolve,reject)=>{
    timer=setTimeout(()=>{try{if(latest)persist(latest,true)}catch(e){reject(e);return}reject(Error("Sync time budget reached; checkpoint retained"));},test?120_000:1_200_000);
    sub=wallet.state().subscribe({next:s=>{
      latest=s;
      try{
        persist(s);
        if(test&&Date.now()-started>60_000&&BigInt(lastCursors.dust)>0n){persist(s,true);resolve(s);}
        else if(s.isSynced){persist(s,true);resolve(s);}
      }catch(e){reject(e);}
    },error:()=>{try{if(latest)persist(latest,true)}catch(e){reject(e);return}reject(Error("Wallet stream failed; last checkpoint retained"));}});
  });
  const balance=state.unshielded.balances[unshieldedToken().raw]??0n;
  const input=state.unshielded.availableCoins.filter(({utxo,meta})=>utxo.intentHash==="e2f1fb4ec7317792fd1ce848e21e05c00d07b98934c0b8cc5221e0310353d4ef"&&utxo.outputNo===0&&utxo.value===5000000000n&&meta.registeredForDustGeneration===false);
  const receiver=hash(String(DustAddress.encodePublicKey(config.networkId,state.dust.publicKey)));
  const identityOk=receiver==="2d7a8e7e8520e9727b0e756c194da9070f83640fa3523aadffb16135e2348efc";
  if(!identityOk)throw Error("DUST receiver mismatch");
  const registered=state.unshielded.availableCoins.filter(({utxo,meta})=>utxo.value===5000000000n&&meta.registeredForDustGeneration===true);const dust=state.dust.balance(new Date()); progress("registration-readback",{fullSync:state.isSynced,oldInputCount:input.length,registeredCount:registered.length,nightRaw:String(balance),dustRaw:String(dust),receiverMatches:identityOk}); if(!state.isSynced||balance!==5000000000n||input.length!==0||registered.length!==1||dust<=0n)throw Error("Registration not independently confirmed");
  progress("result",{restored:!!saved,fullSync:state.isSynced,cursors:counters(state),elapsedMs:Date.now()-started,balanceRaw:String(balance),exactInputCount:input.length,receiverMatches:identityOk,signed:false,submitted:false});
}finally{clearTimeout(timer);sub?.unsubscribe();try{if(wallet)await wallet.stop()}finally{key.fill(0);seeds.shielded.fill(0);seeds.unshielded.fill(0);seeds.dust.fill(0)}}
