# polymarket-market-order-tui

A minimal terminal TUI for Polymarket market orders.

It only does three things:
1. Listens to a TCP port for newline-delimited JSON trade signals.
2. Sends market orders to Polymarket CLOB (`FOK` by default).
3. Shows live status in a terminal dashboard.

The order behavior and defaults are aligned with the Polymarket CLI market-order conventions (`side`, `amount`, `orderType` FOK/FAK).

## Requirements

- Node.js 20+
- A funded Polymarket account
- Private key and funder address

## Install

```bash
npm install
cp .env.example .env
```

Fill `.env`:

```env
PRIVATE_KEY=0x...
FUNDER_ADDRESS=0x...
SIGNATURE_TYPE=1
LISTEN_HOST=127.0.0.1
LISTEN_PORT=8787
REFRESH_MS=800
MAX_LOG_LINES=15
```

`SIGNATURE_TYPE`:
- `0`: browser wallet / EOA
- `1`: magic/email login (common default)
- `2`: gnosis-safe

## Run

```bash
npm run dev
```

## Signal Protocol (TCP)

Send **one JSON object per line** to `LISTEN_HOST:LISTEN_PORT`.

Fields:
- `tokenId` (string, required)
- `side` (`BUY` or `SELL`, required)
- `amount` (number, required)
  - BUY: USDC amount
  - SELL: share amount
- `orderType` (`FOK` or `FAK`, optional, default `FOK`)
- `source` (string, optional)
- `note` (string, optional)

Example:

```json
{"tokenId":"12345678901234567890","side":"BUY","amount":5,"orderType":"FOK","source":"strategy-a"}
```

## Send Test Signal

```bash
printf '{"tokenId":"12345678901234567890","side":"BUY","amount":5,"orderType":"FOK"}\n' | nc 127.0.0.1 8787
```

## Scripts

- `npm run dev` - run directly with `tsx`
- `npm run typecheck` - TypeScript check
- `npm run build` - compile to `dist/`

## Notes

- Orders are queued and executed serially to avoid accidental burst concurrency.
- Bad JSON lines are rejected and shown in the TUI log.
- This is intentionally minimal and does not include copy-trading logic, filtering, or position management.
