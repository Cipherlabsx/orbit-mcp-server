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
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
const API_BASE = "https://orbit-dex.api.cipherlabsx.com/api/v1";
// CIPHER/USD Switchboard On-Demand feed (HTTP-only, Job 1 active)
const CIPHER_USD_FEED = {
    pubkey: "DoquSdks441bYqvcNTMTqsqZB6LHwUHhrwSzUZjpqYyg",
    program: "SBondMDrcV3K4kxZR1HNVT7osZxAHVHgYXL5Ze1oMUv",
    queue: "A43DyUGA7s8eXPxqEjJY6EBu1KKbNgfxF8h17VAHn13w",
    name: "CIPHER/USD",
    maxVariancePct: 5,
    minResponses: 1,
    maxStalenessSlots: 300,
    jobSource: "Orbit Finance API (HTTP)",
    jobEndpoint: `${API_BASE}/pools/EoLGqHKvtK9NcxjjnvSxTYYuFMYDeWTFFyKYj1DcJyPB`,
    jobJsonPath: "$.priceUsd",
};
const CIPHER_MINT = "Ciphern9cCXtms66s8Mm6wCFC27b2JProRQLYmiLMH3N";
// ── HTTP helper ──────────────────────────────────────────────────────────────
async function apiFetch(path) {
    const url = `${API_BASE}${path}`;
    const res = await fetch(url);
    if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`Orbit API ${res.status} at ${url}: ${body}`);
    }
    return res.json();
}
// ── Tool definitions ─────────────────────────────────────────────────────────
const TOOLS = [
    {
        name: "get_pool",
        description: "Get Orbit Finance pool metadata (price, liquidity, fees, reserves). " +
            "Optionally includes binned liquidity distribution around the active bin.",
        inputSchema: {
            type: "object",
            properties: {
                pool: {
                    type: "string",
                    description: "Pool public key (base58). Example: EoLGqHKvtK9NcxjjnvSxTYYuFMYDeWTFFyKYj1DcJyPB",
                },
                includeBins: {
                    type: "boolean",
                    description: "Include bin liquidity data. Default: false.",
                },
                radius: {
                    type: "number",
                    description: "Bin radius around active bin (10–2000). Used when includeBins=true. Default: 60.",
                },
                limit: {
                    type: "number",
                    description: "Max bins returned (20–4000). Used when includeBins=true. Default: 180.",
                },
            },
            required: ["pool"],
        },
    },
    {
        name: "get_bins",
        description: "Get bin liquidity distribution for an Orbit Finance pool. " +
            "Returns bins near the active price with their base/quote reserves and price range.",
        inputSchema: {
            type: "object",
            properties: {
                pool: {
                    type: "string",
                    description: "Pool public key (base58).",
                },
                radius: {
                    type: "number",
                    description: "Bin radius around active bin (10–2000). Default: 60.",
                },
                limit: {
                    type: "number",
                    description: "Max bins returned (20–4000). Default: 180.",
                },
            },
            required: ["pool"],
        },
    },
    {
        name: "get_price",
        description: "Get the current USD price for any token listed on Orbit Finance.",
        inputSchema: {
            type: "object",
            properties: {
                mint: {
                    type: "string",
                    description: "Token mint address (base58). " +
                        "CIPHER mint: Ciphern9cCXtms66s8Mm6wCFC27b2JProRQLYmiLMH3N. " +
                        "USDC mint: EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v.",
                },
            },
            required: ["mint"],
        },
    },
    {
        name: "get_quote",
        description: "Get the relative price between two tokens (base/quote ratio) from Orbit Finance price feeds.",
        inputSchema: {
            type: "object",
            properties: {
                base: {
                    type: "string",
                    description: "Base token mint address (base58). This is the token being priced.",
                },
                quote: {
                    type: "string",
                    description: "Quote token mint address (base58). This is the denomination token.",
                },
            },
            required: ["base", "quote"],
        },
    },
    {
        name: "get_candles",
        description: "Get OHLCV (open/high/low/close/volume) candlestick data for an Orbit Finance pool.",
        inputSchema: {
            type: "object",
            properties: {
                pool: {
                    type: "string",
                    description: "Pool public key (base58).",
                },
                tf: {
                    type: "string",
                    description: "Timeframe. One of: 1m, 5m, 15m, 30m, 1h, 4h, 24h, 1d. Default: 15m.",
                    enum: ["1m", "5m", "15m", "30m", "1h", "4h", "24h", "1d"],
                },
                limit: {
                    type: "number",
                    description: "Number of candles to return (1–1500). Default: 1500.",
                },
            },
            required: ["pool"],
        },
    },
    {
        name: "get_trades",
        description: "Get recent trades for an Orbit Finance pool, ordered newest first.",
        inputSchema: {
            type: "object",
            properties: {
                pool: {
                    type: "string",
                    description: "Pool public key (base58).",
                },
                limit: {
                    type: "number",
                    description: "Number of trades to return (1–200). Default: 50.",
                },
            },
            required: ["pool"],
        },
    },
    {
        name: "get_volume",
        description: "Get trading volume for Orbit Finance pools aggregated by timeframe.",
        inputSchema: {
            type: "object",
            properties: {
                tf: {
                    type: "string",
                    description: "Timeframe. One of: 1m, 5m, 15m, 30m, 1h, 4h, 24h, 1d. Default: 24h.",
                    enum: ["1m", "5m", "15m", "30m", "1h", "4h", "24h", "1d"],
                },
                pools: {
                    type: "string",
                    description: "Comma-separated pool public keys to filter. Omit for all pools.",
                },
            },
            required: [],
        },
    },
    {
        name: "get_feed",
        description: "Get Switchboard On-Demand oracle feed information for CIPHER/USD, " +
            "including the feed public key, configuration, and latest live price. " +
            "Use this to integrate the CIPHER/USD price feed into DeFi protocols (Kamino, Save Finance).",
        inputSchema: {
            type: "object",
            properties: {},
            required: [],
        },
    },
];
// ── Tool handlers ────────────────────────────────────────────────────────────
async function handleGetPool(args) {
    const pool = args.pool;
    const params = new URLSearchParams();
    if (args.includeBins)
        params.set("includeBins", "1");
    if (args.radius != null)
        params.set("radius", String(args.radius));
    if (args.limit != null)
        params.set("limit", String(args.limit));
    const qs = params.toString();
    return apiFetch(`/pools/${pool}${qs ? "?" + qs : ""}`);
}
async function handleGetBins(args) {
    const pool = args.pool;
    const params = new URLSearchParams();
    if (args.radius != null)
        params.set("radius", String(args.radius));
    if (args.limit != null)
        params.set("limit", String(args.limit));
    const qs = params.toString();
    return apiFetch(`/bins/${pool}${qs ? "?" + qs : ""}`);
}
async function handleGetPrice(args) {
    return apiFetch(`/price/${args.mint}`);
}
async function handleGetQuote(args) {
    const params = new URLSearchParams({
        base: args.base,
        quote: args.quote,
    });
    return apiFetch(`/price-quote?${params}`);
}
async function handleGetCandles(args) {
    const pool = args.pool;
    const params = new URLSearchParams();
    if (args.tf)
        params.set("tf", args.tf);
    if (args.limit != null)
        params.set("limit", String(args.limit));
    const qs = params.toString();
    return apiFetch(`/candles/${pool}${qs ? "?" + qs : ""}`);
}
async function handleGetTrades(args) {
    const pool = args.pool;
    const params = new URLSearchParams();
    if (args.limit != null)
        params.set("limit", String(args.limit));
    const qs = params.toString();
    return apiFetch(`/trades/${pool}${qs ? "?" + qs : ""}`);
}
async function handleGetVolume(args) {
    const params = new URLSearchParams();
    if (args.tf)
        params.set("tf", args.tf);
    if (args.pools)
        params.set("pools", args.pools);
    const qs = params.toString();
    return apiFetch(`/volumes${qs ? "?" + qs : ""}`);
}
const CIPHER_USDC_POOL = "EoLGqHKvtK9NcxjjnvSxTYYuFMYDeWTFFyKYj1DcJyPB";
async function handleGetFeed() {
    // Fetch live price from the pool endpoint (price/:mint returns null for CIPHER)
    let livePrice = null;
    try {
        const poolData = await apiFetch(`/pools/${CIPHER_USDC_POOL}`);
        livePrice = poolData.priceUsd ?? null;
    }
    catch {
        // non-fatal — return feed config even if price fetch fails
    }
    return {
        ...CIPHER_USD_FEED,
        livePriceUsd: livePrice,
        integrationNote: "Prepend fetchUpdateIx to your protocol tx. " +
            "On-chain read: feed.get_value(&Clock::get()?, 300, 1, true)?.value",
        updateCostLamports: "20000–100000",
        docs: "https://docs.switchboard.xyz/docs/switchboard/feeds/on-demand",
    };
}
// ── Server setup ─────────────────────────────────────────────────────────────
const server = new Server({ name: "orbit-mcp-server", version: "1.0.0" }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;
    const input = args;
    let result;
    switch (name) {
        case "get_pool":
            result = await handleGetPool(input);
            break;
        case "get_bins":
            result = await handleGetBins(input);
            break;
        case "get_price":
            result = await handleGetPrice(input);
            break;
        case "get_quote":
            result = await handleGetQuote(input);
            break;
        case "get_candles":
            result = await handleGetCandles(input);
            break;
        case "get_trades":
            result = await handleGetTrades(input);
            break;
        case "get_volume":
            result = await handleGetVolume(input);
            break;
        case "get_feed":
            result = await handleGetFeed();
            break;
        default:
            return {
                content: [{ type: "text", text: `Unknown tool: ${name}` }],
                isError: true,
            };
    }
    return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
});
// ── Start ────────────────────────────────────────────────────────────────────
const transport = new StdioServerTransport();
await server.connect(transport);
