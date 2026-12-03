const PREPROD = Object.freeze({
  networkId: "preprod",
  ttlSeconds: 300,
  rpcUrl: "https://rpc.midnight-preprod.blockfrost.io",
  rpcWebSocketUrl: "wss://rpc.midnight-preprod.blockfrost.io",
  indexerUrl: "https://midnight-preprod.blockfrost.io/api/v0",
  indexerWebSocketUrl: "wss://midnight-preprod.blockfrost.io/api/v0/ws",
  proofServerUrl: "http://127.0.0.1:6300",
  proofServerVersion: "9.0.2",
  midnightJsVersion: "5.0.1",
  walletSdkVersion: "2.0.1",
  ledgerPackageVersion: "1.0.2",
});

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,256}$/;

export function buildPreprodConfig(env = process.env) {
  const projectId = env.BLOCKFROST_PROJECT_ID;
  if (!projectId) {
    throw new Error(
      "BLOCKFROST_PROJECT_ID is required for Midnight Preprod; obtain owner approval before accessing or creating credentials",
    );
  }
  if (!TOKEN_PATTERN.test(projectId)) {
    throw new Error("BLOCKFROST_PROJECT_ID has an invalid local format");
  }
  const withProject = (url) => `${url}?project_id=${encodeURIComponent(projectId)}`;
  return Object.freeze({
    networkId: PREPROD.networkId,
    config: Object.freeze({
      networkId: PREPROD.networkId,
      ttlSeconds: PREPROD.ttlSeconds,
    }),
    rpcUrl: withProject(PREPROD.rpcUrl),
    rpcWebSocketUrl: withProject(PREPROD.rpcWebSocketUrl),
    indexerUrl: withProject(PREPROD.indexerUrl),
    indexerWebSocketUrl: withProject(PREPROD.indexerWebSocketUrl),
    proofServerUrl: PREPROD.proofServerUrl,
    expectedVersions: Object.freeze({
      proofServer: PREPROD.proofServerVersion,
      midnightJs: PREPROD.midnightJsVersion,
      walletSdk: PREPROD.walletSdkVersion,
      ledgerPackage: PREPROD.ledgerPackageVersion,
    }),
  });
}

export function sanitizedPreprodPlan() {
  return Object.freeze({ ...PREPROD });
}
