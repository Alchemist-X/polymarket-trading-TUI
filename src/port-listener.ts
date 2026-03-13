import net from "node:net";
import type { MarketOrderType, TradeSide, TradeSignal } from "./types.js";

interface RawSignal {
  tokenId?: unknown;
  side?: unknown;
  amount?: unknown;
  orderType?: unknown;
  source?: unknown;
  note?: unknown;
}

function normalizeSide(value: unknown): TradeSide {
  const side = String(value ?? "").trim().toUpperCase();
  if (side !== "BUY" && side !== "SELL") {
    throw new Error(`Invalid side: ${String(value)}`);
  }
  return side;
}

function normalizeOrderType(value: unknown): MarketOrderType {
  const type = String(value ?? "FOK").trim().toUpperCase();
  if (type !== "FOK" && type !== "FAK") {
    throw new Error(`Invalid orderType: ${String(value)}`);
  }
  return type;
}

function normalizeTokenId(value: unknown): string {
  const tokenId = String(value ?? "").trim();
  if (!tokenId) {
    throw new Error("Missing tokenId");
  }
  return tokenId;
}

function normalizeAmount(value: unknown): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Invalid amount: ${String(value)}`);
  }
  return amount;
}

function parseLine(line: string): TradeSignal {
  const parsed = JSON.parse(line) as RawSignal;
  return {
    tokenId: normalizeTokenId(parsed.tokenId),
    side: normalizeSide(parsed.side),
    amount: normalizeAmount(parsed.amount),
    orderType: normalizeOrderType(parsed.orderType),
    source: typeof parsed.source === "string" ? parsed.source : undefined,
    note: typeof parsed.note === "string" ? parsed.note : undefined,
    receivedAt: Date.now(),
    rawLine: line,
  };
}

export interface PortListener {
  close(): Promise<void>;
}

export function startPortListener(
  host: string,
  port: number,
  onSignal: (signal: TradeSignal) => void,
  onBadMessage: (rawLine: string, error: string) => void,
): Promise<PortListener> {
  return new Promise((resolve, reject) => {
    const sockets = new Set<net.Socket>();

    const server = net.createServer((socket) => {
      sockets.add(socket);
      let buffer = "";

      socket.setEncoding("utf8");
      socket.on("data", (chunk: string) => {
        buffer += chunk;
        while (true) {
          const idx = buffer.indexOf("\n");
          if (idx === -1) break;

          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line) continue;

          try {
            onSignal(parseLine(line));
          } catch (error) {
            onBadMessage(line, error instanceof Error ? error.message : String(error));
          }
        }
      });

      socket.on("error", () => {
        sockets.delete(socket);
      });

      socket.on("close", () => {
        sockets.delete(socket);
      });
    });

    server.on("error", reject);

    server.listen(port, host, () => {
      resolve({
        close: async () => {
          for (const socket of sockets) {
            socket.destroy();
          }
          await new Promise<void>((done, closeReject) => {
            server.close((error) => {
              if (error) closeReject(error);
              else done();
            });
          });
        },
      });
    });
  });
}
