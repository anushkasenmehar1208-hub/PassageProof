import { createHash, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { NetworkId, WalletSeeds } from "@midnightntwrk/wallet-sdk";
import { createKeystore } from "@midnightntwrk/wallet-sdk/unshielded/v2";

export const KEYCHAIN_ACCOUNT = "wallet-master-seed";
export const KEYCHAIN_SERVICE = "org.lunafy.passageproof.midnight-preprod.v1";
export const PREPROD_WALLET_PROFILE = Object.freeze({
  keychainService: KEYCHAIN_SERVICE,
  networkId: NetworkId.NetworkId.PreProd,
});
export const PREVIEW_WALLET_PROFILE = Object.freeze({
  keychainService: "org.lunafy.passageproof.midnight-preview.v1",
  networkId: NetworkId.NetworkId.Preview,
});

const KEYCHAIN_HELPER = fileURLToPath(
  new URL("./wallet-keychain-helper.swift", import.meta.url),
);

function runKeychainHelper(command, profile, options = {}) {
  return spawnSync("/usr/bin/xcrun", [
    "swift",
    KEYCHAIN_HELPER,
    command,
    profile.keychainService,
  ], {
    encoding: "utf8",
    maxBuffer: 64 * 1024,
    ...options,
  });
}

export function keychainEntryExists(profile = PREPROD_WALLET_PROFILE) {
  const result = runKeychainHelper("exists", profile);
  if (result.status !== 0) {
    throw new Error(`macOS Keychain lookup failed with status ${result.status}`);
  }
  return result.stdout.trim() === "true";
}

export function createKeychainSeed(profile = PREPROD_WALLET_PROFILE) {
  if (keychainEntryExists(profile)) {
    throw new Error("Midnight Preprod wallet already exists; refusing to overwrite it");
  }

  const seed = randomBytes(32);
  const seedHex = seed.toString("hex");
  try {
    const result = runKeychainHelper("add", profile, { input: `${seedHex}\n` });
    if (result.status !== 0) {
      throw new Error(`macOS Keychain write failed with status ${result.status}`);
    }
  } finally {
    seed.fill(0);
  }
}

export function readKeychainSeed(profile = PREPROD_WALLET_PROFILE) {
  const result = runKeychainHelper("get", profile);
  if (result.status !== 0) {
    throw new Error(`macOS Keychain read failed with status ${result.status}`);
  }

  const seedHex = result.stdout.trim();
  if (!/^[0-9a-f]{64}$/u.test(seedHex)) {
    throw new Error("Keychain wallet seed has an unexpected format");
  }
  return Buffer.from(seedHex, "hex");
}

export function derivePublicProfile(
  masterSeed,
  networkId = NetworkId.NetworkId.PreProd,
) {
  if (!(masterSeed instanceof Uint8Array) || masterSeed.length !== 32) {
    throw new TypeError("Midnight wallet master seed must be exactly 32 bytes");
  }

  const walletSeeds = WalletSeeds.fromMasterSeed(masterSeed);
  try {
    const keystore = createKeystore(
      { kind: "schnorr", secret: walletSeeds.unshielded },
      networkId,
    );
    const address = keystore.getBech32Address().asString();
    if (!address.startsWith(`mn_addr_${networkId}1`)) {
      throw new Error("Official Wallet SDK returned an address for the wrong network");
    }
    return {
      address,
      addressFingerprint: createHash("sha256").update(address).digest("hex"),
      networkId,
      signingScheme: "schnorr",
    };
  } finally {
    walletSeeds.shielded.fill(0);
    walletSeeds.unshielded.fill(0);
    walletSeeds.dust.fill(0);
  }
}
