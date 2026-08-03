# Strikeboard

A compact options-chain and trade-idea dashboard prepared for Tastytrade's Open API. It runs as a dependency-free static app for interface work and includes a Vercel serverless boundary for broker access.

## Run locally

Open `index.html` directly to explore the demo dashboard. A local static server is preferable for the refresh action, although it will gracefully remain in demo mode without the API endpoint.

## Connect Tastytrade

1. Deploy to Vercel (or move `api/chain.js` into your preferred backend).
2. Set `TASTY_SESSION_TOKEN` only in server-side environment variables. Do not expose it in browser JavaScript.
3. Optionally set `TASTY_API_BASE` for certification/sandbox and `TASTY_ACCEPT_VERSION` to the currently supported API version.
4. Implement a server-side DXLink client that subscribes to the `streamer-symbol` values from the chain response, then exposes a narrow, authenticated quote feed to the browser. The REST option-chain endpoint provides instruments; live bid/ask/Greeks belong on the streaming feed.

The Tastytrade Open API supports the `GET /option-chains/{underlying_symbol}` chain endpoint, and its official documentation describes sandbox access and streaming market data: https://developer.tastytrade.com/basic-api-usage/

This is a research dashboard, not investment advice. Any order-building or submission flow should require explicit user review and broker-side risk checks.
