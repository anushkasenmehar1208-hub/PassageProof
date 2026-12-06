#!/usr/bin/env node

import { createHash } from "node:crypto";
import { WebSocket } from "ws";

globalThis.WebSocket = WebSocket;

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
import { unshieldedToken } from "@midnightntwrk/ledger-v9";

import { buildPreviewConfig } from "./preview-config.mjs";
import {
  PREVIEW_WALLET_PROFILE,
  readKeychainSeed,
} from "./wallet-keychain-lib.mjs";

const SYNC_TIMEOUT_MS = 600_000;
const FUNDING_TIMEOUT_MS = 300_000;

function fingerprint(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

function waitForWalletCheckpoint(wallet, requireFunded) {
  const timeoutMs = requireFunded ? FUNDING_TIMEOUT_MS : SYNC_TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    let subscription;
    const timer = setTimeout(() => {
      subscription?.unsubscribe();
      reject(
        new Error(
          `Preview wallet ${requireFunded ? "funding observation" : "sync"} timed out after ${timeoutMs}ms`,
        ),
      );
    }, timeoutMs);

    subscription = wallet.state().subscribe({
      next(state) {
        const nightBalance =
          state.unshielded.balances[unshieldedToken().raw] ?? 0n;
        if ((requireFunded && nightBalance > 0n) || (!requireFunded && state.isSynced)) {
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
const estimateRegistration = process.argv.includes("--estimate-registration");
const requireFunded =
  estimateRegistration || process.argv.includes("--require-funded");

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
  const checkpoint = await waitForWalletCheckpoint(wallet, requireFunded);
  const unshieldedAddress = unshieldedKeystore.getBech32Address().asString();
  const dustAddress = String(
    DustAddress.encodePublicKey(preview.networkId, checkpoint.dust.publicKey),
  );
  const nightBalance =
    checkpoint.unshielded.balances[unshieldedToken().raw] ?? 0n;
  const dustBalance = checkpoint.dust.balance(new Date());
  const unregisteredNightUtxos = checkpoint.unshielded.availableCoins.filter(
    (coin) => coin.meta?.registeredForDustGeneration !== true,
  );

  let registrationIntent;
  if (estimateRegistration) {
    const estimate = await wallet.estimateRegistration(unregisteredNightUtxos);
    registrationIntent = {
      signingInvoked: false,
      transactionBuilt: false,
      inputCount: unregisteredNightUtxos.length,
      inputs: unregisteredNightUtxos.map(({ utxo, meta }) => ({
        intentHash: utxo.intentHash,
        outputNo: utxo.outputNo,
        valueRaw: utxo.value.toString(),
        ownerFingerprint: fingerprint(utxo.owner),
        registeredForDustGeneration: meta.registeredForDustGeneration,
        createdAt: meta.ctime.toISOString(),
      })),
      dustReceiverFingerprint: fingerprint(dustAddress),
      estimatedFeeRaw: estimate.fee.toString(),
      generation: estimate.dustGenerationEstimations.map(({ dust }) => ({
        generatedNowRaw: dust.generatedNow.toString(),
        maxCapRaw: dust.maxCap.toString(),
        rateRaw: dust.rate.toString(),
        maxCapReachedAt: dust.maxCapReachedAt.toISOString(),
      })),
    };
  }

  if (requireFunded && nightBalance <= 0n) {
    throw new Error("Preview wallet synchronized but no tNIGHT was observed");
  }

  console.log(
    JSON.stringify(
      {
        networkId: preview.networkId,
        connected: {
          shielded: checkpoint.shielded.progress.isConnected,
          unshielded: checkpoint.unshielded.progress.isConnected,
          dust: checkpoint.dust.progress.isConnected,
        },
        facadeSyncedAtCheckpoint: checkpoint.isSynced,
        unshieldedAddressFingerprint: fingerprint(unshieldedAddress),
        dustAddressFingerprint: fingerprint(dustAddress),
        nightBalanceRaw: nightBalance.toString(),
        nightBalance: `${nightBalance / 1_000_000n}.${(nightBalance % 1_000_000n)
          .toString()
          .padStart(6, "0")}`,
        dustBalanceRaw: dustBalance.toString(),
        unregisteredNightUtxos: unregisteredNightUtxos.length,
        registrationIntent,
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
