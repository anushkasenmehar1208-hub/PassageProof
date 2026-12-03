import assert from "node:assert/strict";
import test from "node:test";

import { buildPreviewConfig, sanitizedPreviewPlan } from "./preview-config.mjs";

test("Preview configuration uses credential-free official Ledger 9 endpoints", () => {
  const config = buildPreviewConfig();
  assert.equal(config.networkId, "preview");
  assert.equal(config.endpoints.node, "https://rpc.preview.midnight.network");
  assert.equal(
    config.endpoints.indexer,
    "https://indexer.preview.midnight.network/api/v4/graphql",
  );
  assert.equal(
    config.endpoints.indexerWebSocket,
    "wss://indexer.preview.midnight.network/api/v4/graphql/ws",
  );
  assert.equal(
    config.endpoints.faucet,
    "https://midnight-tmnight-preview.nethermind.dev/",
  );
  assert.equal(config.endpoints.proofServer, "http://127.0.0.1:6300");
  assert.equal(config.versions.walletSdk, "2.0.1");
  assert.equal(config.versions.midnightJs, "5.0.1");
  assert.equal(config.versions.proofServer, "9.0.2");
  assert(!JSON.stringify(config).includes("project_id"));
});

test("Preview plan keeps signing and broadcasting disabled", () => {
  const plan = sanitizedPreviewPlan();
  assert.equal(plan.credentialsRequired, false);
  assert.equal(plan.mainnetDisabled, true);
  assert.equal(plan.signingAuthorized, false);
  assert.equal(plan.broadcastAuthorized, false);
});
