/**
 * orbit-mcp-server — Orbit Finance DEX API exposed as MCP tools
 *
 * Transport: stdio (compatible with OKX Onchain OS and Claude Desktop)
 *
 * 8 tools:
 *   get_pool     — single pool metadata + optional bin liquidity
 *   get_bins     — bin liquidity data near the active price
 *   get_price    — current USD price for any token mint
 *   get_quote    — relative price between two token mints
 *   get_candles  — OHLCV candlestick data for a pool
 *   get_trades   — recent trades for a pool
 *   get_volume   — trading volume by timeframe
 *   get_feed     — Switchboard On-Demand oracle feed info for CIPHER/USD
 */
export {};
