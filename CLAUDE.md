# Orbit MCP Server — Claude Context

## What this is
MCP (Model Context Protocol) server exposing 8 Orbit Finance tools to AI agents via stdio transport.

## Architecture
- `src/index.ts` — single-file server; all 8 tools defined here
- `dist/` — compiled JS; run with `node dist/index.js`
- Transport: stdio JSON-RPC (Claude Desktop / any MCP client)
- Data source: `https://orbit-dex.api.cipherlabsx.com/api/v1`

## Tools exposed
`get_pool`, `get_bins`, `get_price`, `get_quote`, `get_candles`, `get_trades`, `get_volume`, `get_feed`

## What NOT to touch
- stdio transport config — MCP clients expect stdin/stdout; don't switch to HTTP without updating client config
- `dist/` — build output; rebuild with `npm run build`

## Current status
- Read-only (no wallet/signing)
- All logic in `src/index.ts`; add tools there
- Deploy by pointing MCP client config (e.g., Claude Desktop `mcp_servers`) at `node dist/index.js`
