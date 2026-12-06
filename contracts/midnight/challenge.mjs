import {randomBytes} from "node:crypto";
const HEX32=/^[0-9a-f]{64}$/;
const nonzero=x=>typeof x==="string"&&HEX32.test(x)&&x!=="0".repeat(64);
// One verifier session. Losing state on restart invalidates outstanding challenges.
// A live reader must independently authenticate a pinned contract and current chain;
// this class deliberately cannot turn supplied JSON into authenticated chain evidence.
export class ChallengeSession{
 #pending=new Map();
 #consumed=new Set();
 #clock;
 #midnightNetwork;
 constructor(clock=Date.now,{midnightNetwork="preprod"}={}){
  if(midnightNetwork!=="preprod"&&midnightNetwork!=="preview")throw Error("Unsupported Midnight test network");
  this.#clock=clock;this.#midnightNetwork=midnightNetwork;
 }
 issue(contract,recordId,cardanoLink){
  if(![contract,recordId,cardanoLink].every(nonzero))throw Error("Invalid public identity");
  const now=this.#clock();
  for(const [k,v] of this.#pending)if(v.expiresAt<=now)this.#pending.delete(k);
  if(this.#pending.size>=64||this.#consumed.size>=1024)throw Error("Session capacity; restart verifier and issue fresh challenge");
  let nonce;do{nonce=randomBytes(32).toString("hex")}while(this.#pending.has(nonce)||this.#consumed.has(nonce));
  const record=Object.freeze({network:this.#midnightNetwork,contract,recordId,cardanoLink,nonce,issuedAt:now,expiresAt:now+120000});
  this.#pending.set(nonce,record);return record;
 }
 // Compare already authenticated reader results, not a proof verifier by itself.
 // Inputs are from the trusted adapter, not an uploaded receipt or browser claim.
 evaluate(nonce,midnight,cardano){
  const c=this.#pending.get(nonce),now=this.#clock();
  const unknown=reason=>({status:"UNKNOWN",reason});
  if(!c||now<c.issuedAt||now>=c.expiresAt){this.#pending.delete(nonce);return unknown("Challenge absent, expired or consumed");}
  const fresh=x=>Number.isSafeInteger(x?.observedAt)&&x.observedAt>=c.issuedAt&&now-x.observedAt>=0&&now-x.observedAt<=30000;
  if(!fresh(midnight)||!fresh(cardano))return unknown("Fresh independent evidence required from both chains");
  if(midnight.network!==c.network||midnight.contract!==c.contract||midnight.recordId!==c.recordId||midnight.cardanoLink!==c.cardanoLink||cardano.network!=="preprod"||cardano.commitment!==c.cardanoLink)return unknown("Wrong network, root or link");
  if(midnight.active===false||cardano.status==="revoked"||cardano.status==="superseded"||cardano.status==="compromised"){
   this.#pending.delete(nonce);this.#consumed.add(nonce);
   return {status:"REJECTED",reason:"Linked record or revision no longer active/current"};
  }
  if(midnight.active!==true||cardano.status!=="current"||midnight.challenge!==nonce||midnight.challengeRecord!==c.recordId||midnight.proofTransactionConfirmed!==true)return unknown("Confirmed matching proof transaction and current revision required");
  this.#pending.delete(nonce);this.#consumed.add(nonce);
  return {status:"MATCHED_AUTHENTICATED_INPUTS",reason:"Policy checks passed for reader-provided evidence; not a standalone cryptographic verification"};
 }
}
