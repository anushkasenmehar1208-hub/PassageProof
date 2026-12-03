import { buildPreviewConfig } from "./preview-config.mjs";

const config = buildPreviewConfig();
const probes = [
  {
    name: "nodeRpc",
    url: config.endpoints.node,
    options: {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "system_health",
        params: [],
      }),
    },
  },
  {
    name: "indexerGraphql",
    url: config.endpoints.indexer,
    options: {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "query PassageProofProbe { __typename }" }),
    },
  },
  { name: "faucet", url: config.endpoints.faucet, options: { method: "GET" } },
];

const results = [];
for (const probe of probes) {
  const startedAt = Date.now();
  const response = await fetch(probe.url, {
    ...probe.options,
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.text();
  results.push({
    elapsedMs: Date.now() - startedAt,
    name: probe.name,
    ok: response.ok,
    responseMatched:
      probe.name === "nodeRpc"
        ? body.includes('"isSyncing":false')
        : probe.name === "indexerGraphql"
          ? body.includes('"__typename":"Query"')
          : body.includes("Midnight Faucet"),
    status: response.status,
  });
}

if (results.some((result) => !result.ok || !result.responseMatched)) {
  process.exitCode = 1;
}

console.log(JSON.stringify({
  checkedAt: new Date().toISOString(),
  networkId: config.networkId,
  results,
}, null, 2));
