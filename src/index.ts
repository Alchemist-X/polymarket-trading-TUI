import { initClient, executeMarketOrder } from "./client.js";
import { loadConfig } from "./env.js";
import { startPortListener } from "./port-listener.js";
import type { AppState, TradeSignal } from "./types.js";
import {
  logExecution,
  logSignalAccepted,
  logSignalRejected,
  pushLog,
  render,
} from "./tui.js";

async function main() {
  const config = loadConfig();
  const client = await initClient(config);

  const state: AppState = {
    startedAt: Date.now(),
    host: config.listenHost,
    port: config.listenPort,
    queueDepth: 0,
    acceptedSignals: 0,
    rejectedSignals: 0,
    successOrders: 0,
    failedOrders: 0,
    logs: [],
  };

  pushLog(state, config.maxLogLines, "Engine booted");
  if (config.dryRun) {
    pushLog(state, config.maxLogLines, "DRY_RUN=true (orders will NOT be sent)");
  }
  render(state);

  let shuttingDown = false;
  let queue = Promise.resolve();

  const enqueue = (signal: TradeSignal) => {
    state.queueDepth += 1;
    queue = queue
      .then(async () => {
        const result = await executeMarketOrder(client, signal, config.dryRun);
        if (result.ok) state.successOrders += 1;
        else {
          state.failedOrders += 1;
          state.lastError = result.error;
        }
        logExecution(state, result, config.maxLogLines);
      })
      .catch((error) => {
        state.failedOrders += 1;
        state.lastError = error instanceof Error ? error.message : String(error);
      })
      .finally(() => {
        state.queueDepth = Math.max(0, state.queueDepth - 1);
      });
  };

  const listener = await startPortListener(
    config.listenHost,
    config.listenPort,
    (signal) => {
      state.acceptedSignals += 1;
      logSignalAccepted(state, signal, config.maxLogLines);
      enqueue(signal);
    },
    (rawLine, error) => {
      state.rejectedSignals += 1;
      state.lastError = error;
      logSignalRejected(state, rawLine, error, config.maxLogLines);
    },
  );

  pushLog(
    state,
    config.maxLogLines,
    `Listening on ${config.listenHost}:${config.listenPort}`,
  );

  const timer = setInterval(() => render(state), config.refreshMs);

  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;

    clearInterval(timer);
    pushLog(state, config.maxLogLines, "Shutting down...");
    render(state);

    await listener.close();
    await queue;

    process.stdout.write("\n");
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`Fatal error: ${msg}`);
  process.exit(1);
});
