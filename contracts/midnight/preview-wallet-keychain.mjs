#!/usr/bin/env node

import {
  createKeychainSeed,
  derivePublicProfile,
  keychainEntryExists,
  KEYCHAIN_ACCOUNT,
  PREVIEW_WALLET_PROFILE,
  readKeychainSeed,
} from "./wallet-keychain-lib.mjs";

function usage() {
  console.error("Usage: node preview-wallet-keychain.mjs <init|status>");
  process.exitCode = 2;
}

function publicStatus(created) {
  const seed = readKeychainSeed(PREVIEW_WALLET_PROFILE);
  try {
    return {
      created,
      keychain: {
        account: KEYCHAIN_ACCOUNT,
        service: PREVIEW_WALLET_PROFILE.keychainService,
      },
      ...derivePublicProfile(seed, PREVIEW_WALLET_PROFILE.networkId),
      secretPrinted: false,
      testnetOnly: true,
    };
  } finally {
    seed.fill(0);
  }
}

const command = process.argv[2];
if (command === "init") {
  createKeychainSeed(PREVIEW_WALLET_PROFILE);
  console.log(JSON.stringify(publicStatus(true), null, 2));
} else if (command === "status") {
  if (!keychainEntryExists(PREVIEW_WALLET_PROFILE)) {
    console.log(JSON.stringify({ exists: false, networkId: "preview" }, null, 2));
  } else {
    console.log(JSON.stringify({ exists: true, ...publicStatus(false) }, null, 2));
  }
} else {
  usage();
}
