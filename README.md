# Strikeboard

A compact options-chain and trade-idea dashboard prepared for Tastytrade's Open API. The dashboard is served by a small TypeScript service that keeps broker credentials on the server.

## Run locally

Install dependencies and start the app:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. Until credentials are configured, the chain view remains in demo mode and `/api/health` reports `tastytradeConfigured: false`.

## Connect Tastytrade

1. Copy `.env.example` to `.env` and keep the default sandbox base URL.
2. Use **Connect sandbox** in the local dashboard to sign in. Credentials are sent only to the localhost service, exchanged at Tastytrade's sandbox, and the returned session token remains in server memory. It is never written to disk.
3. Alternatively, set a server-only `TASTY_ACCESS_TOKEN` or `TASTY_SESSION_TOKEN`. Do not expose it in browser JavaScript or commit it.
4. Verify the connection with `GET /api/tasty/accounts`, then use the typed read-only endpoints for balances, positions, and nested option chains.
5. Implement a server-side DXLink client that subscribes to the `streamer-symbol` values from the chain response, then exposes a narrow, authenticated quote feed to the browser. The REST option-chain endpoint provides instruments; live bid/ask/Greeks belong on the streaming feed.

Available read-only endpoints:

- `GET /api/health`
- `GET /api/tasty/accounts`
- `GET /api/tasty/accounts/{account-number}/balances`
- `GET /api/tasty/accounts/{account-number}/positions`
- `GET /api/tasty/chain?symbol=SPY`

The Tastytrade Open API supports the `GET /option-chains/{underlying_symbol}` chain endpoint, and its official documentation describes sandbox access and streaming market data: https://developer.tastytrade.com/basic-api-usage/

This is a research dashboard, not investment advice. Any order-building or submission flow should require explicit user review and broker-side risk checks.
