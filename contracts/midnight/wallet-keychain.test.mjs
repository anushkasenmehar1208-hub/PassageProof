import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

import {
  derivePublicProfile,
  PREVIEW_WALLET_PROFILE,
} from "./wallet-keychain-lib.mjs";

test("derives a stable official Preprod unshielded address without exposing seed", () => {
  const seed = randomBytes(32);
  try {
    const first = derivePublicProfile(seed);
    const second = derivePublicProfile(seed);
    assert.equal(first.address, second.address);
    assert.match(first.address, /^mn_addr_preprod1/u);
    assert.equal(first.networkId, "preprod");
    assert.equal(first.signingScheme, "schnorr");
    assert.equal(first.addressFingerprint.length, 64);
    assert(!JSON.stringify(first).includes(seed.toString("hex")));
  } finally {
    seed.fill(0);
  }
});

test("rejects master seeds of the wrong length", () => {
  assert.throws(() => derivePublicProfile(Buffer.alloc(31)), /exactly 32 bytes/u);
});

test("derives a distinct Preview address from the same synthetic seed", () => {
  const seed = Buffer.alloc(32, 7);
  const preprod = derivePublicProfile(seed);
  const preview = derivePublicProfile(seed, PREVIEW_WALLET_PROFILE.networkId);
  assert.match(preview.address, /^mn_addr_preview1/u);
  assert.equal(preview.networkId, "preview");
  assert.notEqual(preview.address, preprod.address);
  seed.fill(0);
});
