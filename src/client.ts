import { ClobClient, type Chain, OrderType, Side } from "@polymarket/clob-client";
import { Wallet } from "ethers";
import type { AppConfig, OrderExecution, TradeSignal } from "./types.js";

const HOST = "https://clob.polymarket.com";
const CHAIN_ID: Chain = 137;

export async function initClient(config: AppConfig): Promise<ClobClient> {
  const signer = new Wallet(config.privateKey);
  const boot = new ClobClient(HOST, CHAIN_ID, signer);
  const creds = await boot.deriveApiKey();
  return new ClobClient(
    HOST,
    CHAIN_ID,
    signer,
    creds,
    config.signatureType,
    config.funderAddress,
  );
}

export async function executeMarketOrder(
  client: ClobClient,
  signal: TradeSignal,
  dryRun = false,
): Promise<OrderExecution> {
  const startedAt = Date.now();

  try {
    if (dryRun) {
      return {
        signal,
        startedAt,
        finishedAt: Date.now(),
        ok: true,
        orderId: "dry-run",
        response: { dryRun: true },
      };
    }

    const side = signal.side === "BUY" ? Side.BUY : Side.SELL;
    const orderType = signal.orderType === "FAK" ? OrderType.FAK : OrderType.FOK;

    const response = await client.createAndPostMarketOrder(
      {
        tokenID: signal.tokenId,
        amount: signal.amount,
        side,
        orderType,
      },
      undefined,
      orderType,
    );

    const orderId = (response as any)?.orderID || (response as any)?.orderId || undefined;
    const ok = Boolean((response as any)?.success || orderId);

    return {
      signal,
      startedAt,
      finishedAt: Date.now(),
      ok,
      orderId,
      response,
      error: ok ? undefined : JSON.stringify(response),
    };
  } catch (error) {
    return {
      signal,
      startedAt,
      finishedAt: Date.now(),
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
