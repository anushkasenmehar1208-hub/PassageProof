import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createKeystore} from "@midnightntwrk/wallet-sdk";
import {Intent,Transaction,UnshieldedOffer,DustRegistration,DustActions,SignatureEnabled,unshieldedToken} from "@midnightntwrk/ledger-v9";
import {reviewUnsignedToSigned} from "./preview-dust-body-review.mjs";
const h=b=>createHash("sha256").update(b).digest("hex");
const key=createKeystore({kind:"schnorr",secret:new Uint8Array(32).fill(17)},"preview");
const other=createKeystore({kind:"schnorr",secret:new Uint8Array(32).fill(23)},"preview");
const pk=key.getPublicKey(),token=unshieldedToken().raw;
const when=new Date("2026-12-03T12:00:00Z");
const decode=tx=>Transaction.deserialize("signature","pre-proof","pre-binding",tx.serialize());
function fixture({fee=100n,amount=100n,receiver=1n,ttl=new Date("2026-12-03T13:00:00Z"),network="preview"}={}) {
  const intent=Intent.new(ttl);
  intent.guaranteedUnshieldedOffer=UnshieldedOffer.new([{value:amount,type:token,owner:pk,intentHash:"a".repeat(64),outputNo:0}],[{value:amount,type:token,owner:key.getAddress()}],[]);
  intent.dustActions=new DustActions("signature","pre-proof",when,[],[new DustRegistration("signature",pk,receiver,fee)]);
  return Transaction.fromParts(network,undefined,undefined,intent);
}
function signedCopy(unsigned, signer=key) {
  const tx=decode(unsigned),i=tx.intents.get(1),r=i.dustActions.registrations[0];
  const sig=new SignatureEnabled(signer.signData(i.signatureData(1)));
  i.guaranteedUnshieldedOffer=i.guaranteedUnshieldedOffer.addSignatures([sig]);
  i.dustActions=new DustActions("signature","pre-proof",i.dustActions.ctime,[],[new DustRegistration("signature",r.nightKey,r.dustAddress,r.allowFeePayment,sig)]);
  tx.intents=tx.intents.set(1,i);
  return decode(tx);
}
const approved=fixture(), bodyHash=h(approved.intents.get(1).signatureData(1));
test("valid synthetic signed registration passes strict exact-payload review despite erased serialization mismatch",()=>{
  const signed=signedCopy(approved);
  assert.notEqual(h(approved.eraseSignatures().serialize()),h(signed.eraseSignatures().serialize()));
  assert.equal(reviewUnsignedToSigned(approved,signed,bodyHash).registrationSignatureValid,true);
});
for(const [name,change] of Object.entries({fee:{fee:101n},amount:{amount:101n},receiver:{receiver:2n},ttl:{ttl:new Date("2026-12-03T13:01:00Z")},network:{network:"preprod"}})){
  test("reject changed "+name,()=>assert.throws(()=>reviewUnsignedToSigned(approved,signedCopy(fixture(change)),bodyHash)));
}
test("reject wrong signer",()=>assert.throws(()=>reviewUnsignedToSigned(approved,signedCopy(approved,other),bodyHash)));
test("reject missing signature",()=>assert.throws(()=>reviewUnsignedToSigned(approved,approved,bodyHash)));
test("reject wrong approval hash",()=>assert.throws(()=>reviewUnsignedToSigned(approved,signedCopy(approved),"0".repeat(64))));
