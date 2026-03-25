# orbit-mcp-server

MCP (Model Context Protocol) server that exposes the Orbit Finance DEX API as tools for AI agents. Compatible with OKX Onchain OS, Claude Desktop, and any MCP-capable agent runtime.

**Transport:** stdio

---

## Tools

| Tool | Description |
|------|-------------|
| `get_pool` | Pool metadata — price, liquidity, fees, reserves. Optional bin data. |
| `get_bins` | Bin liquidity distribution around the active price. |
| `get_price` | Current USD price for any token mint on Orbit Finance. |
| `get_quote` | Relative price between two token mints (base/quote ratio). |
| `get_candles` | OHLCV candlestick data for a pool at any supported timeframe. |
| `get_trades` | Recent trades for a pool, newest first. |
| `get_volume` | Trading volume aggregated by timeframe (1m → 1d). |
| `get_feed` | Switchboard On-Demand oracle feed info for CIPHER/USD — address, config, live price. |

API base: `https://orbit-dex.api.cipherlabsx.com/api/v1`

---

## Setup

```bash
npm install
npm run build
```

## Run

```bash
node dist/index.js
```

The server reads from stdin and writes to stdout (MCP stdio protocol).

## Dev (no build step)

```bash
npm run dev
```

---

## OKX Onchain OS integration

Add to your MCP config:

```json
{
  "mcpServers": {
    "orbit": {
      "command": "node",
      "args": ["/path/to/orbit-mcp-server/dist/index.js"]
    }
  }
}
```

## Claude Desktop integration

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "orbit": {
      "command": "node",
      "args": ["C:/path/to/orbit-mcp-server/dist/index.js"]
    }
  }
}
```

---

## Tool reference

### `get_pool`
```
pool         string   required  Pool public key (base58)
includeBins  boolean  optional  Include bin liquidity data. Default: false
radius       number   optional  Bin radius (10–2000). Default: 60
limit        number   optional  Max bins (20–4000). Default: 180
```

CIPHER/USDC pool: `EoLGqHKvtK9NcxjjnvSxTYYuFMYDeWTFFyKYj1DcJyPB`

### `get_bins`
```
pool    string   required  Pool public key
radius  number   optional  Bin radius (10–2000). Default: 60
limit   number   optional  Max bins (20–4000). Default: 180
```

### `get_price`
```
mint  string  required  Token mint address (base58)
```
CIPHER mint: `Ciphern9cCXtms66s8Mm6wCFC27b2JProRQLYmiLMH3N`

### `get_quote`
```
base   string  required  Base token mint (token being priced)
quote  string  required  Quote token mint (denomination)
```

### `get_candles`
```
pool   string  required  Pool public key
tf     string  optional  Timeframe: 1m|5m|15m|30m|1h|4h|24h|1d. Default: 15m
limit  number  optional  Candles to return (1–1500). Default: 1500
```

### `get_trades`
```
pool   string  required  Pool public key
limit  number  optional  Trades to return (1–200). Default: 50
```

### `get_volume`
```
tf     string  optional  Timeframe: 1m|5m|15m|30m|1h|4h|24h|1d. Default: 24h
pools  string  optional  Comma-separated pool pubkeys. Omit for all pools.
```

### `get_feed`
No parameters. Returns:
- `pubkey` — Switchboard feed account (`DoquSdks441bYqvcNTMTqsqZB6LHwUHhrwSzUZjpqYyg`)
- `livePriceUsd` — current CIPHER/USD price from Orbit API
- `maxVariancePct`, `minResponses`, `maxStalenessSlots` — feed config
- `integrationNote` — how to prepend `fetchUpdateIx` to a protocol transaction

---

## CIPHER/USD Switchboard feed

For protocols integrating the oracle feed directly:

```typescript
import * as sb from "@switchboard-xyz/on-demand";
import { CrossbarClient } from "@switchboard-xyz/common";

const FEED = new PublicKey("DoquSdks441bYqvcNTMTqsqZB6LHwUHhrwSzUZjpqYyg");
const pullFeed = new sb.PullFeed(sbProgram, FEED);
const crossbar = CrossbarClient.default();

const [ixns, lookupTables] = await pullFeed.fetchUpdateIx({
  crossbarClient: crossbar,
  numSignatures: 1,
});

// prepend ixns to your protocol tx — update must come first
```

On-chain read (Rust/Anchor):
```rust
let result = feed.get_value(&Clock::get()?, 300, 1, true)?;
let cipher_price_usd: f64 = result.value;
```
