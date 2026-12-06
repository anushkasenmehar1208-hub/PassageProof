#!/usr/bin/env node

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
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
import {
  Transaction,
  unshieldedToken,
} from "@midnightntwrk/ledger-v9";

import { buildPreviewConfig } from "./preview-config.mjs";
import {
  PREVIEW_WALLET_PROFILE,
  readKeychainSeed,
} from "./wallet-keychain-lib.mjs";
import { deriveCheckpointKey, loadCheckpoint } from "./preview-sync-checkpoint.mjs";

const SYNC_TIMEOUT_MS = 900_000;
const MAXIMUM_FEE_RAW = 1_000_000_000_000_000n;
const EXPECTED_RECEIVER_FINGERPRINT = "2d7a8e7e8520e9727b0e756c194da9070f83640fa3523aadffb16135e2348efc";
const EXPECTED_OWNER_FINGERPRINT = "93ea8ce4af9049ff8b3e751f250c259e675dd09aae1ca478b3bb4c4bbf99a77e";
const EXPECTED_INPUT = Object.freeze({
  intentHash: "e2f1fb4ec7317792fd1ce848e21e05c00d07b98934c0b8cc5221e0310353d4ef",
  outputNo: 0,
  value: 5_000_000_000n,
});
// A failed signing attempt must retain its original review bytes and guard.
if (process.argv.length > 3 || (process.argv.length === 3 && !["--fresh-review", "--checkpoint-review"].includes(process.argv[2]))) {
  throw new Error("Unknown unsigned preparation option");
}
const ARTIFACT_PATH = resolve(
  process.cwd(),
  process.argv.includes("--checkpoint-review")
    ? "../../.toolchains/p6-preview-dust/unsigned-registration-checkpoint.json"
    : process.argv.includes("--fresh-review")
    ? "../../.toolchains/p6-preview-dust/unsigned-registration-next.json"
    : "../../.toolchains/p6-preview-dust/unsigned-registration.json",
);

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

async function waitForFullSync(wallet) {
  let timeout, subscription, last = 0;
  const started = performance.now();
  try {
    subscription = wallet.state().subscribe({
      next(state) {
        if (performance.now() - last < 15_000 && !state.isSynced) return;
        last = performance.now();
        const summary = p => ({
          connected: p.isConnected,
          applied: String(p.appliedIndex ?? p.appliedId ?? "unknown"),
          highest: String(p.highestIndex ?? p.highestTransactionId ?? "unknown"),
        });
        console.error(JSON.stringify({
          stage: "sync", elapsedSeconds: Math.round((last-started)/1000),
          synced: state.isSynced,
          shielded: summary(state.shielded.progress),
          unshielded: summary(state.unshielded.progress),
          dust: summary(state.dust.progress),
        }));
      },
      error() { console.error("Preview state observation interrupted."); },
    });
    return await Promise.race([
      wallet.waitForSyncedState(),
      new Promise((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("Preview wallet sync timed out")),
          SYNC_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    clearTimeout(timeout);
    subscription?.unsubscribe();
  }
}

function asPlainUtxoWithMeta({ utxo, meta }) {
  return {
    utxo: {
      value: utxo.value,
      type: utxo.type,
      owner: utxo.owner,
      intentHash: utxo.intentHash,
      outputNo: utxo.outputNo,
    },
    meta: {
      ctime: meta.ctime,
      registeredForDustGeneration: meta.registeredForDustGeneration,
    },
  };
}

const masterSeed = readKeychainSeed(PREVIEW_WALLET_PROFILE);
const checkpointKey = deriveCheckpointKey(masterSeed);
const seeds = WalletSeeds.fromMasterSeed(masterSeed);
masterSeed.fill(0);

let wallet;
let bookedTransaction;
const startedAt = performance.now();
try {
  const preview = buildPreviewConfig();
  if (preview.networkId !== "preview") {
    throw new Error(`Refusing non-Preview network: ${preview.networkId}`);
  }

  const unshieldedKeystore = createKeystore(
    { kind: "schnorr", secret: seeds.unshielded },
    preview.networkId,
  );
  // Checkpoints are acceleration hints, not confirmation. The existing full-sync
  // and exact input/receiver checks below remain mandatory after restoration.
  const saved = loadCheckpoint(
    resolve("../../.toolchains/p6-preview-dust/checkpoint.enc"),
    checkpointKey,
    sha256(unshieldedKeystore.getBech32Address().asString()),
  );
  console.error(JSON.stringify({ stage: "restore", restored: !!saved, cursors: saved?.cursors ?? null }));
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
    shielded: (config) => saved ? ShieldedWallet(config).restore(saved.snapshots.shielded) : ShieldedWallet(config).startWithSeed(seeds.shielded),
    unshielded: (config) => saved ? UnshieldedWallet(config).restore(saved.snapshots.unshielded) :
      UnshieldedWallet(config).startWithPublicKey(PublicKey.fromKeyStore(unshieldedKeystore)),
    dust: (config) => saved ? DustWallet(config).restore(saved.snapshots.dust) : DustWallet(config).startWithSeed(seeds.dust),
  });
  await wallet.start(seeds);
  const state = await waitForFullSync(wallet);

  if (!state.isSynced || state.activeProtocolVersion < 2_000_000n) {
    throw new Error("Preview wallet is not fully synchronized on Ledger 9");
  }

  const nightType = unshieldedToken().raw;
  const matchingInputs = state.unshielded.availableCoins.filter(
    ({ utxo, meta }) =>
      utxo.type === nightType &&
      utxo.intentHash === EXPECTED_INPUT.intentHash &&
      utxo.outputNo === EXPECTED_INPUT.outputNo &&
      utxo.value === EXPECTED_INPUT.value &&
      meta.registeredForDustGeneration === false,
  );
  if (matchingInputs.length !== 1) {
    throw new Error(`Expected one exact unregistered input, found ${matchingInputs.length}`);
  }

  const input = matchingInputs[0];
  if (sha256(String(input.utxo.owner)) !== EXPECTED_OWNER_FINGERPRINT) {
    throw new Error("Previously reviewed faucet owner fingerprint changed");
  }
  const nightUtxosWithMeta = [
    {
      ...input.utxo,
      ctime: input.meta.ctime,
      registeredForDustGeneration: input.meta.registeredForDustGeneration,
    },
  ];
  // Ledger 9 serializes timestamps at second precision.
  const createdAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  const ttl = new Date(createdAt.getTime() + 60 * 60 * 1000);
  const split = await wallet.dust.splitNightUtxosForDustRegistration(
    createdAt,
    nightUtxosWithMeta,
    true,
  );
  if (split.guaranteedUtxos.length !== 1 || split.fallibleUtxos.length !== 0) {
    throw new Error("Unexpected DUST-registration input split");
  }
  if (split.feePayment < MAXIMUM_FEE_RAW) {
    throw new Error(
      `Generated DUST ${split.feePayment} is below maximum fee ${MAXIMUM_FEE_RAW}`,
    );
  }

  const guaranteed = split.guaranteedUtxos.map(({ utxo }) =>
    asPlainUtxoWithMeta({
      utxo,
      meta: {
        ctime: utxo.ctime,
        registeredForDustGeneration: utxo.registeredForDustGeneration,
      },
    }),
  );
  const fallible = split.fallibleUtxos.map(({ utxo }) =>
    asPlainUtxoWithMeta({
      utxo,
      meta: {
        ctime: utxo.ctime,
        registeredForDustGeneration: utxo.registeredForDustGeneration,
      },
    }),
  );
  const verifyingKey = unshieldedKeystore.getPublicKey();
  const receiver = await wallet.dust.getAddress();
  const receiverText = String(
    DustAddress.encodePublicKey(preview.networkId, state.dust.publicKey),
  );

  if (sha256(receiverText) !== EXPECTED_RECEIVER_FINGERPRINT) {
    throw new Error("Previously reviewed DUST receiver fingerprint changed");
  }
  console.error("Fresh Preview sync and exact funded input verified; preparing unsigned-only review.");
  bookedTransaction = await wallet.unshielded.rotateUtxos(
    guaranteed,
    fallible,
    verifyingKey,
    ttl,
  );
  const unsignedHandle = await wallet.dust.attachDustRegistration(
    bookedTransaction,
    createdAt,
    verifyingKey,
    receiver,
    MAXIMUM_FEE_RAW,
  );
  const calculatedFee = await wallet.dust.calculateFee([unsignedHandle]);
  if (calculatedFee > MAXIMUM_FEE_RAW) {
    throw new Error(
      `Calculated fee ${calculatedFee} exceeds maximum ${MAXIMUM_FEE_RAW}`,
    );
  }
  await wallet.dust.ensureFeeCoverage(
    createdAt,
    nightUtxosWithMeta,
    MAXIMUM_FEE_RAW,
    calculatedFee,
  );

  const serialized = Buffer.from(unsignedHandle.serialize());
  const independentlyDecoded = Transaction.deserialize(
    "signature",
    "pre-proof",
    "pre-binding",
    serialized,
  );
  const compactTransaction = independentlyDecoded.toString(true);
  if (!compactTransaction.startsWith('StandardTransaction { network_id: "preview",')) {
    throw new Error("Independently decoded transaction is not labeled Preview");
  }
  const intent = independentlyDecoded.intents?.get(1);
  const offer = intent?.guaranteedUnshieldedOffer;
  const registration = intent?.dustActions?.registrations[0];
  if (independentlyDecoded.intents?.size !== 1 ||
      independentlyDecoded.rewards || independentlyDecoded.guaranteedOffer ||
      (independentlyDecoded.fallibleOffer?.size ?? 0) !== 0 ||
      !intent || !offer || !registration || intent.actions.length !== 0 ||
      intent.dustActions.registrations.length !== 1 || intent.dustActions.spends.length !== 0 ||
      (intent.fallibleUnshieldedOffer?.inputs.length ?? 0) !== 0 ||
      (intent.fallibleUnshieldedOffer?.outputs.length ?? 0) !== 0) {
    throw new Error("Unsigned registration is missing its intent, offer, or DUST action");
  }
  if (offer.inputs.length !== 1 || offer.outputs.length !== 1 || offer.signatures.length !== 0) {
    throw new Error("Unsigned registration must have exactly one input and one output");
  }
  const decodedInput = offer.inputs[0];
  const decodedOutput = offer.outputs[0];
  const expectedOwner = unshieldedKeystore.getAddress();
  if (
    decodedInput.intentHash !== EXPECTED_INPUT.intentHash ||
    decodedInput.outputNo !== EXPECTED_INPUT.outputNo ||
    decodedInput.value !== EXPECTED_INPUT.value ||
    decodedInput.type !== nightType ||
    decodedInput.owner.tag !== verifyingKey.tag || decodedInput.owner.value !== verifyingKey.value ||
    registration.nightKey.tag !== verifyingKey.tag || registration.nightKey.value !== verifyingKey.value ||
    decodedOutput.value !== EXPECTED_INPUT.value ||
    decodedOutput.type !== nightType ||
    String(decodedOutput.owner) !== String(expectedOwner) ||
    registration.dustAddress !== receiver.data ||
    registration.allowFeePayment !== MAXIMUM_FEE_RAW ||
    intent.ttl.getTime() !== ttl.getTime()
  ) {
    throw new Error("Independent unsigned-transaction field verification failed");
  }

  const signingPayload = Buffer.from(intent.signatureData(1));
  const bodyHash = sha256(signingPayload);
  const serializedHash = sha256(serialized);
  const intentHash = intent.intentHash(1);
  const result = {
    schemaVersion: 1,
    networkId: preview.networkId,
    mainnet: false,
    protocolVersion: state.activeProtocolVersion.toString(),
    stage: unsignedHandle.stage,
    createdAt: createdAt.toISOString(),
    ttl: ttl.toISOString(),
    transactionBodyHashSha256: bodyHash,
    hashDefinition: "SHA-256 of SDK intent.signatureData(1), not a finalized transaction ID",
    unsignedTransactionSha256: serializedHash,
    unsignedTransactionBytes: serialized.length,
    intentHash,
    input: {
      outpoint: `${decodedInput.intentHash}#${decodedInput.outputNo}`,
      valueRaw: decodedInput.value.toString(),
      tokenType: decodedInput.type,
      ownerFingerprint: sha256(String(input.utxo.owner)),
    },
    outputs: [
      {
        valueRaw: decodedOutput.value.toString(),
        tokenType: decodedOutput.type,
        ownerFingerprint: sha256(String(decodedOutput.owner)),
      },
    ],
    dustReceiverFingerprint: sha256(receiverText),
    calculatedFeeRaw: calculatedFee.toString(),
    maximumFeeRaw: MAXIMUM_FEE_RAW.toString(),
    generatedDustAvailableRaw: split.feePayment.toString(),
    feeWithinMaximum: calculatedFee <= MAXIMUM_FEE_RAW,
    maximumWithinGeneratedDust: MAXIMUM_FEE_RAW <= split.feePayment,
    nightConserved: decodedOutput.value === decodedInput.value,
    signingPayloadBytes: signingPayload.length,
    signingInvoked: false,
    submitted: false,
    secretPrinted: false,
    elapsedMs: Math.round(performance.now() - startedAt),
  };

  const artifact = {
    ...result,
    wire: {
      wireFormat: 1,
      protocolVersion: state.activeProtocolVersion.toString(),
      stage: unsignedHandle.stage,
      transaction: serialized.toString("hex"),
    },
  };
  mkdirSync(dirname(ARTIFACT_PATH), { recursive: true, mode: 0o700 });
  writeFileSync(ARTIFACT_PATH, `${JSON.stringify(artifact, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
    flag: "wx",
  });
  console.log(JSON.stringify({ ...result, artifactPath: ARTIFACT_PATH }, null, 2));
} finally {
  try {
    if (bookedTransaction && wallet) {
      await wallet.unshielded.revertTransaction(bookedTransaction);
    }
  } finally {
    try {
      if (wallet) await wallet.stop();
    } finally {
      checkpointKey.fill(0);
      seeds.shielded.fill(0);
      seeds.unshielded.fill(0);
      seeds.dust.fill(0);
    }
  }
}
