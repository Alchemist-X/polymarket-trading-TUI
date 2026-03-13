import chalk from "chalk";
import type { AppState, OrderExecution, TradeSignal } from "./types.js";

function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-GB", { hour12: false });
}

function shorten(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 3)}...`;
}

function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function pushLog(state: AppState, maxLogLines: number, message: string): void {
  state.logs.push(`${chalk.dim(fmtTime(Date.now()))} ${message}`);
  if (state.logs.length > maxLogLines) {
    state.logs = state.logs.slice(-maxLogLines);
  }
}

export function logSignalAccepted(state: AppState, signal: TradeSignal, maxLogLines: number): void {
  const text = `SIG ${signal.side} $${signal.amount} ${shorten(signal.tokenId, 16)} ${chalk.dim(signal.orderType)}`;
  pushLog(state, maxLogLines, chalk.cyan(text));
}

export function logSignalRejected(state: AppState, rawLine: string, error: string, maxLogLines: number): void {
  const text = `BAD ${shorten(rawLine, 54)} -> ${shorten(error, 40)}`;
  pushLog(state, maxLogLines, chalk.yellow(text));
}

export function logExecution(state: AppState, execution: OrderExecution, maxLogLines: number): void {
  const latency = fmtDuration(execution.finishedAt - execution.startedAt);
  if (execution.ok) {
    const text = `OK  ${execution.signal.side} $${execution.signal.amount} ${shorten(execution.signal.tokenId, 16)} id=${shorten(execution.orderId ?? "n/a", 14)} ${latency}`;
    pushLog(state, maxLogLines, chalk.green(text));
    return;
  }

  const text = `ERR ${execution.signal.side} $${execution.signal.amount} ${shorten(execution.signal.tokenId, 16)} ${shorten(execution.error ?? "unknown", 36)} ${latency}`;
  pushLog(state, maxLogLines, chalk.red(text));
}

export function render(state: AppState): void {
  const uptime = fmtDuration(Date.now() - state.startedAt);
  const total = state.successOrders + state.failedOrders;

  process.stdout.write("\x1b[2J\x1b[H");
  process.stdout.write(chalk.bold("Polymarket Market-Order TUI\n"));
  process.stdout.write(`${chalk.dim("Listening:")} ${state.host}:${state.port}\n`);
  process.stdout.write(`${chalk.dim("Uptime:")} ${uptime}  ${chalk.dim("Queue:")} ${state.queueDepth}\n`);
  process.stdout.write(`${chalk.dim("Signals:")} accepted=${state.acceptedSignals} rejected=${state.rejectedSignals}\n`);
  process.stdout.write(`${chalk.dim("Orders:")} success=${state.successOrders} failed=${state.failedOrders} total=${total}\n`);

  if (state.lastError) {
    process.stdout.write(`${chalk.dim("LastError:")} ${chalk.red(shorten(state.lastError, 96))}\n`);
  }

  process.stdout.write(`\n${chalk.bold("Recent Logs")}:\n`);
  if (state.logs.length === 0) {
    process.stdout.write(`${chalk.dim("  (no activity yet)")}\n`);
  } else {
    for (const line of state.logs) {
      process.stdout.write(`  ${line}\n`);
    }
  }

  process.stdout.write(`\n${chalk.dim("Input format: one JSON per line over TCP. Ctrl+C to exit.")}\n`);
}
