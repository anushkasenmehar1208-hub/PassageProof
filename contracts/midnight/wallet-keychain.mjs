#!/usr/bin/env node

import {
  createKeychainSeed,
  derivePublicProfile,
  keychainEntryExists,
  KEYCHAIN_ACCOUNT,
  KEYCHAIN_SERVICE,
  readKeychainSeed,
} from "./wallet-keychain-lib.mjs";

function usage() {
  console.error("Usage: node wallet-keychain.mjs <init|status>");
  process.exitCode = 2;
}

function publicStatus(created) {
  const seed = readKeychainSeed();
  try {
    return {
      created,
      keychain: {
        account: KEYCHAIN_ACCOUNT,
        service: KEYCHAIN_SERVICE,
      },
      ...derivePublicProfile(seed),
      secretPrinted: false,
      testnetOnly: true,
    };
  } finally {
    seed.fill(0);
  }
}

const command = process.argv[2];
if (command === "init") {
  createKeychainSeed();
  console.log(JSON.stringify(publicStatus(true), null, 2));
} else if (command === "status") {
  if (!keychainEntryExists()) {
    console.log(JSON.stringify({ exists: false, testnetOnly: true }, null, 2));
  } else {
    console.log(JSON.stringify({ exists: true, ...publicStatus(false) }, null, 2));
  }
} else {
  usage();
}
