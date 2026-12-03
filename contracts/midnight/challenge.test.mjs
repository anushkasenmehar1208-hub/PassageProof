import test from "node:test";
import assert from "node:assert/strict";
import {ChallengeSession} from "./challenge.mjs";
const contract="11".repeat(32),recordId="22".repeat(32),cardanoLink="33".repeat(32);
function fixture(midnightNetwork="preprod"){
 let now=100000;
 const s=new ChallengeSession(()=>now,{midnightNetwork}),c=s.issue(contract,recordId,cardanoLink);
 const m={network:midnightNetwork,contract,recordId,cardanoLink,active:true,challenge:c.nonce,challengeRecord:recordId,proofTransactionConfirmed:true,observedAt:now};
 const a={network:"preprod",commitment:cardanoLink,status:"current",observedAt:now};
 return {s,c,m,a,advance:x=>{now+=x}};
}
test("challenge policy: matching fresh inputs, single-use challenge and restart fail closed",()=>{
 const {s,c,m,a}=fixture();
 assert.equal(s.evaluate(c.nonce,m,a).status,"MATCHED_AUTHENTICATED_INPUTS");
 assert.equal(s.evaluate(c.nonce,m,a).status,"UNKNOWN");
 assert.equal(new ChallengeSession().evaluate(c.nonce,m,a).status,"UNKNOWN");
});
test("challenge policy: stale, wrong network/link/root, absent confirmation and expiry",()=>{
 const {s,c,m,a,advance}=fixture();
 for(const other of [{...m,network:"mainnet"},{...m,contract:"44".repeat(32)},{...m,cardanoLink:"44".repeat(32)},{...m,challenge:"55".repeat(32)},{...m,proofTransactionConfirmed:false}]){
  assert.equal(s.evaluate(c.nonce,other,a).status,"UNKNOWN");
 }
 advance(31000);assert.equal(s.evaluate(c.nonce,m,a).status,"UNKNOWN");
 advance(90000);assert.equal(s.evaluate(c.nonce,m,a).status,"UNKNOWN");
});
test("challenge policy: revoked, superseded and compromised state disqualify old proof",()=>{
 for(const status of ["revoked","superseded","compromised"]){
  const {s,c,m,a}=fixture();assert.equal(s.evaluate(c.nonce,m,{...a,status}).status,"REJECTED");
 }
 const {s,c,m,a}=fixture();assert.equal(s.evaluate(c.nonce,{...m,active:false},a).status,"REJECTED");
});

test("explicit Midnight Preview session retains independent Cardano Preprod pin",()=>{
 const {s,c,m,a}=fixture("preview");
 assert.equal(c.network,"preview");
 assert.equal(s.evaluate(c.nonce,{...m,network:"preprod"},a).status,"UNKNOWN");
 assert.equal(s.evaluate(c.nonce,m,{...a,network:"preview"}).status,"UNKNOWN");
 assert.equal(s.evaluate(c.nonce,{...m,network:"mainnet"},a).status,"UNKNOWN");
 assert.equal(s.evaluate(c.nonce,m,a).status,"MATCHED_AUTHENTICATED_INPUTS");
 assert.equal(s.evaluate(c.nonce,m,a).status,"UNKNOWN");
});
test("default Preprod rejects Preview and other network configurations fail closed",()=>{
 const s=new ChallengeSession(()=>100000),c=s.issue(contract,recordId,cardanoLink);
 assert.equal(c.network,"preprod");
 const m={network:"preview",contract,recordId,cardanoLink,active:true,challenge:c.nonce,challengeRecord:recordId,proofTransactionConfirmed:true,observedAt:100000};
 const a={network:"preprod",commitment:cardanoLink,status:"current",observedAt:100000};
 assert.equal(s.evaluate(c.nonce,m,a).status,"UNKNOWN");
 assert.equal(s.evaluate(c.nonce,{...m,network:"preprod"},a).status,"MATCHED_AUTHENTICATED_INPUTS");
 for(const midnightNetwork of ["mainnet","testnet","",null])assert.throws(()=>new ChallengeSession(()=>100000,{midnightNetwork}));
});
test("Preview revocation remains terminal and restart invalidates pending challenge",()=>{
 const {s,c,m,a}=fixture("preview");
 assert.equal(new ChallengeSession(()=>100000,{midnightNetwork:"preview"}).evaluate(c.nonce,m,a).status,"UNKNOWN");
 assert.equal(s.evaluate(c.nonce,{...m,active:false},a).status,"REJECTED");
 assert.equal(s.evaluate(c.nonce,m,a).status,"UNKNOWN");
});
