import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import { Serialization, deserializeTx, blake2b, HexBlob } from "@meshsdk/core-cst";

export type PaymentWitness = { publicKey: string; signature: string };

export function rawTransactionParts(cbor: string) {
  assert.match(cbor, /^(?:[0-9a-f]{2})+$/);
  const reader = new Serialization.CborReader(cbor);
  assert.equal(reader.readStartArray(), 4);
  const body = Buffer.from(reader.readEncodedValue()).toString("hex");
  const rawWitness = Buffer.from(reader.readEncodedValue()).toString("hex");
  assert.equal(reader.readBoolean(), true);
  reader.readNull(); reader.readEndArray();
  const w = new Serialization.CborReader(rawWitness);
  const count = w.readStartMap();
  assert(count !== null && count >= 0 && count <= 8);
  const fields = new Map<number, string>();
  for (let i=0; i<count; i++) {
    const key = Number(w.readInt());
    assert(Number.isSafeInteger(key) && key >= 0 && key <= 7 && !fields.has(key));
    fields.set(key, Buffer.from(w.readEncodedValue()).toString("hex"));
  }
  w.readEndMap();
  return {body,fields};
}

// Only attach verified public payment witnesses; never re-encode existing script data.
export function attachReviewedPaymentWitnesses(unsigned: string, approvedBodyHash: string, witnesses: readonly PaymentWitness[]): string {
  const tx = deserializeTx(unsigned), before = rawTransactionParts(unsigned);
  assert.equal(tx.toCbor(), unsigned);
  assert.equal(tx.body().hash().toString(), approvedBodyHash);
  assert.equal(tx.body().networkId(), 0);
  assert(!before.fields.has(0) && !before.fields.has(2));
  assert(witnesses.length > 0 && witnesses.length <= 5);
  const signers = witnesses.map(w => {
    assert.match(w.publicKey,/^[0-9a-f]{64}$/); assert.match(w.signature,/^[0-9a-f]{128}$/);
    const pk=createPublicKey({key:Buffer.from("302a300506032b6570032100"+w.publicKey,"hex"),format:"der",type:"spki"});
    assert(verify(null,Buffer.from(approvedBodyHash,"hex"),pk,Buffer.from(w.signature,"hex")));
    return blake2b.hash(HexBlob(w.publicKey),28);
  });
  assert.equal(new Set(signers).size,signers.length);
  assert.deepEqual(signers.slice().sort(),(tx.body().requiredSigners()?.values()??[]).map(x=>x.toCore()).sort());
  const writer=new Serialization.CborWriter();
  writer.writeStartMap(before.fields.size+1);
  writer.writeInt(0); writer.writeTag(258); writer.writeStartArray(witnesses.length);
  for (const w of witnesses) {
    writer.writeStartArray(2);writer.writeByteString(Buffer.from(w.publicKey,"hex"));writer.writeByteString(Buffer.from(w.signature,"hex"));
  }
  for(const [key,value] of before.fields){writer.writeInt(key);writer.writeEncodedValue(Buffer.from(value,"hex"));}
  const cbor="84"+before.body+writer.encodeAsHex()+"f5f6";
  const after=rawTransactionParts(cbor);
  assert.equal(after.body,before.body);after.fields.delete(0);assert.deepEqual(after.fields,before.fields);
  const signed=deserializeTx(cbor);
  assert.equal(signed.body().hash().toString(),approvedBodyHash);
  assert.equal(signed.toCbor(),cbor);
  assert.deepEqual(new Map(signed.witnessSet().vkeys()?.values().map(x=>x.toCore())),new Map(witnesses.map(w=>[w.publicKey,w.signature])));
  return cbor;
}
