import assert from "node:assert/strict";
import * as L from "@midnightntwrk/ledger-v9";

export const NETWORK = "passageproof-local-only";

export const blockAt = (now) => {
  const seconds = BigInt(Math.floor(+now / 1000));
  return {
    secondsSinceEpoch: seconds,
    secondsSinceEpochErr: 0,
    parentBlockHash: "00".repeat(32),
    lastBlockTime: seconds - 1n,
  };
};

export const deserialize = (bytes) =>
  L.Transaction.deserialize("signature", "proof", "binding", bytes);

export const strict = () => {
  const settings = new L.WellFormedStrictness();
  assert(
    settings.verifyContractProofs &&
      settings.verifyNativeProofs &&
      settings.verifySignatures &&
      settings.enforceLimits,
  );
  // This isolated harness has no wallet inputs. Proof/signature/limit checks
  // remain enabled; only coin balancing is outside the local-ledger scope.
  settings.enforceBalancing = false;
  return settings;
};

export function apply(ledger, transaction, now) {
  const verified = transaction.wellFormed(ledger, strict(), now);
  const [next, result] = ledger.apply(
    verified,
    new L.TransactionContext(ledger, blockAt(now)),
  );
  assert.equal(result.type, "success", result.error);
  return next;
}
