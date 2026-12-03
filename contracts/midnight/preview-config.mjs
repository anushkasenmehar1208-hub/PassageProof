const PINNED_VERSIONS = Object.freeze({
  compactToolchain: "0.36.1",
  compactRuntime: "0.21.0",
  midnightJs: "5.0.1",
  walletSdk: "2.0.1",
  ledger: "9.1.0.1",
  ledgerPackage: "1.0.2",
  proofServer: "9.0.2",
  indexer: "4.4.101",
});

const PREVIEW_ENDPOINTS = Object.freeze({
  indexer: "https://indexer.preview.midnight.network/api/v4/graphql",
  indexerWebSocket:
    "wss://indexer.preview.midnight.network/api/v4/graphql/ws",
  node: "https://rpc.preview.midnight.network",
  faucet: "https://midnight-tmnight-preview.nethermind.dev/",
  proofServer: "http://127.0.0.1:6300",
});

export function buildPreviewConfig() {
  return Object.freeze({
    endpoints: PREVIEW_ENDPOINTS,
    networkId: "preview",
    transactionTtlSeconds: 300,
    versions: PINNED_VERSIONS,
  });
}

export function sanitizedPreviewPlan() {
  return Object.freeze({
    ...buildPreviewConfig(),
    credentialsRequired: false,
    mainnetDisabled: true,
    signingAuthorized: false,
    broadcastAuthorized: false,
  });
}
