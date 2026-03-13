export type TradeSide = "BUY" | "SELL";
export type MarketOrderType = "FOK" | "FAK";

export interface TradeSignal {
  tokenId: string;
  side: TradeSide;
  amount: number;
  orderType: MarketOrderType;
  source?: string;
  note?: string;
  receivedAt: number;
  rawLine: string;
}

export interface OrderExecution {
  signal: TradeSignal;
  startedAt: number;
  finishedAt: number;
  ok: boolean;
  orderId?: string;
  response?: unknown;
  error?: string;
}

export interface AppState {
  startedAt: number;
  host: string;
  port: number;
  queueDepth: number;
  acceptedSignals: number;
  rejectedSignals: number;
  successOrders: number;
  failedOrders: number;
  lastError?: string;
  logs: string[];
}

export interface AppConfig {
  privateKey: string;
  funderAddress: string;
  signatureType: number;
  dryRun: boolean;
  listenHost: string;
  listenPort: number;
  refreshMs: number;
  maxLogLines: number;
}
