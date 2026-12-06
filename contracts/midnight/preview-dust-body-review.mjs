import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { addressFromKey, unshieldedToken, verifySignature } from "@midnightntwrk/ledger-v9";

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

// This reviewer is offline: no wallet, signer, network or file access.
function inspect(tx) {
  assert(tx.toString(true).startsWith('StandardTransaction { network_id: "preview",'));
  assert.equal(tx.intents?.size, 1);
  assert.equal(tx.rewards, undefined);
  assert.equal(tx.guaranteedOffer, undefined);
  assert.equal(tx.fallibleOffer?.size ?? 0, 0);
  const intent = tx.intents.get(1);
  assert(intent);
  assert.equal(intent.binding.instance, "pre-binding");
  assert.equal(intent.actions.length, 0);
  assert.equal(intent.fallibleUnshieldedOffer, undefined);
  const offer = intent.guaranteedUnshieldedOffer;
  const dust = intent.dustActions;
  assert(offer && dust);
  assert.equal(offer.inputs.length, 1);
  assert.equal(offer.outputs.length, 1);
  assert.equal(dust.spends.length, 0);
  assert.equal(dust.registrations.length, 1);
  const input = offer.inputs[0], output = offer.outputs[0], registration = dust.registrations[0];
  assert.equal(input.type, unshieldedToken().raw);
  assert.equal(input.type, output.type);
  assert.equal(input.value, output.value);
  assert.equal(output.owner, addressFromKey(input.owner));
  assert.deepEqual(registration.nightKey, input.owner);
  assert.notEqual(registration.dustAddress, undefined);
  const payload = Buffer.from(intent.signatureData(1));
  return {
    intent, offer, registration, payload,
    body: {
      intentHash: intent.intentHash(1),
      bindingRandomness: tx.bindingRandomness,
      ttl: intent.ttl.toISOString(),
      registrationTime: dust.ctime.toISOString(),
      input: { value: input.value, type: input.type, owner: input.owner, intentHash: input.intentHash, outputNo: input.outputNo },
      output: { value: output.value, type: output.type, owner: output.owner },
      nightKey: registration.nightKey,
      dustAddress: registration.dustAddress,
      feeAllowance: registration.allowFeePayment,
    },
  };
}

export function reviewUnsignedToSigned(unsigned, signed, expectedHash) {
  const a = inspect(unsigned), b = inspect(signed);
  assert.equal(a.offer.signatures.length, 0, "review input must be unsigned");
  assert.equal(a.registration.signature, undefined, "review input already has registration signature");
  assert.equal(sha256(a.payload), expectedHash, "approved payload hash mismatch");
  assert(a.payload.equals(b.payload), "signed payload bytes differ");
  assert.deepEqual(b.body, a.body, "public body fields differ");
  assert.equal(b.offer.signatures.length, 1, "wrong signature count");
  assert(b.registration.signature, "missing DUST signature");
  assert(verifySignature(b.body.input.owner, b.payload, b.offer.signatures[0].value), "invalid offer signature");
  assert(verifySignature(b.body.nightKey, b.payload, b.registration.signature.value), "invalid DUST registration signature");
  return Object.freeze({bodyHash:expectedHash,exactPayload:true,exactPublicFields:true,offerSignatureValid:true,registrationSignatureValid:true});
}
