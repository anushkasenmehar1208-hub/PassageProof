#!/usr/bin/env node

import { createHash } from "node:crypto";

import {
  DustAddress,
  DustWallet,
  InMemoryTransactionHistoryStorage,
  PublicKey,
  ShieldedWallet,
  UnshieldedWallet,
  WalletEntrySchema,
  WalletFacade,
  WalletSeeds,
  createKeystore,
  mergeWalletEntries,
} from "@midnightntwrk/wallet-sdk";

import { buildPreviewConfig } from "./preview-config.mjs";
import {
  PREVIEW_WALLET_PROFILE,
  readKeychainSeed,
} from "./wallet-keychain-lib.mjs";

const SYNC_TIMEOUT_MS = 600_000;

function fingerprint(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

function waitForWalletSynced(wallet, timeoutMs = SYNC_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    let subscription;
    const timer = setTimeout(() => {
      subscription?.unsubscribe();
      reject(new Error(`Preview wallet sync timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    subscription = wallet.state().subscribe({
      next(state) {
        if (state.isSynced) {
          clearTimeout(timer);
          subscription.unsubscribe();
          resolve(state);
        }
      },
      error(error) {
        clearTimeout(timer);
        subscription?.unsubscribe();
        reject(error);
      },
    });
  });
}

const masterSeed = readKeychainSeed(PREVIEW_WALLET_PROFILE);
const seeds = WalletSeeds.fromMasterSeed(masterSeed);
masterSeed.fill(0);

let wallet;
const startedAt = performance.now();
try {
  const preview = buildPreviewConfig();
  const unshieldedKeystore = createKeystore(
    { kind: "schnorr", secret: seeds.unshielded },
    preview.networkId,
  );

  const configuration = {
    networkId: preview.networkId,
    indexerClientConnection: {
      indexerHttpUrl: preview.endpoints.indexer,
      indexerWsUrl: preview.endpoints.indexerWebSocket,
    },
    provingServerUrl: new URL(preview.endpoints.proofServer),
    relayURL: new URL(preview.endpoints.node.replace(/^http/u, "ws")),
    txHistoryStorage: new InMemoryTransactionHistoryStorage(
      WalletEntrySchema,
      mergeWalletEntries,
    ),
    costParameters: {
      additionalFeeOverhead: 300_000_000_000_000n,
      feeBlocksMargin: 5,
    },
  };

  wallet = await WalletFacade.init({
    configuration,
    shielded: (config) => ShieldedWallet(config).startWithSeed(seeds.shielded),
    unshielded: (config) =>
      UnshieldedWallet(config).startWithPublicKey(
        PublicKey.fromKeyStore(unshieldedKeystore),
      ),
    dust: (config) => DustWallet(config).startWithSeed(seeds.dust),
  });

  await wallet.start(seeds);
  const synced = await waitForWalletSynced(wallet);
  const unshieldedAddress = unshieldedKeystore.getBech32Address().asString();
  const dustAddress = String(
    DustAddress.encodePublicKey(preview.networkId, synced.dust.publicKey),
  );

  console.log(
    JSON.stringify(
      {
        networkId: preview.networkId,
        connected: {
          shielded: synced.shielded.progress.isConnected,
          unshielded: synced.unshielded.progress.isConnected,
          dust: synced.dust.progress.isConnected,
        },
        facadeSyncedAtCheckpoint: synced.isSynced,
        unshieldedAddressFingerprint: fingerprint(unshieldedAddress),
        dustAddressFingerprint: fingerprint(dustAddress),
        elapsedMs: Math.round(performance.now() - startedAt),
        readOnly: true,
        signed: false,
        submitted: false,
        secretPrinted: false,
      },
      null,
      2,
    ),
  );
} finally {
  try {
    if (wallet) await wallet.stop();
  } finally {
    seeds.shielded.fill(0);
    seeds.unshielded.fill(0);
    seeds.dust.fill(0);
  }
}
