import assert from "node:assert/strict";
import test from "node:test";
import { buildPreprodConfig, sanitizedPreprodPlan } from "./preprod-config.mjs";

test("preprod configuration fails closed without credentials", () => {
  assert.throws(() => buildPreprodConfig({}), /BLOCKFROST_PROJECT_ID is required/);
  assert.throws(
    () => buildPreprodConfig({ BLOCKFROST_PROJECT_ID: "short secret!" }),
    /invalid local format/,
  );
});

test("preprod configuration pins Ledger 9 SDKs and official endpoints", () => {
  const token = "synthetic_preprod_project_token_12345";
  const config = buildPreprodConfig({ BLOCKFROST_PROJECT_ID: token });
  assert.equal(config.networkId, "preprod");
  assert.deepEqual(config.config, { networkId: "preprod", ttlSeconds: 300 });
  assert.match(
    config.rpcUrl,
    /^https:\/\/rpc\.midnight-preprod\.blockfrost\.io(?:\/|\?)/,
  );
  assert.match(config.indexerUrl, /^https:\/\/midnight-preprod\.blockfrost\.io\/api\/v0/);
  assert(config.rpcUrl.endsWith(encodeURIComponent(token)));
  assert.equal(config.proofServerUrl, "http://127.0.0.1:6300");
  assert.deepEqual(config.expectedVersions, {
    proofServer: "9.0.2",
    midnightJs: "5.0.1",
    walletSdk: "2.0.1",
    ledgerPackage: "1.0.2",
  });
  assert(!JSON.stringify(sanitizedPreprodPlan()).includes(token));
});
