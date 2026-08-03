// Vercel serverless endpoint. Keep the Tastytrade session credential on the server.
const API_BASE = process.env.TASTY_API_BASE || 'https://api.tastyworks.com';

export default async function handler(request, response) {
  const symbol = String(request.query.symbol || 'SPY').toUpperCase().replace(/[^A-Z.]/g, '');
  const token = process.env.TASTY_SESSION_TOKEN;
  if (!token) return response.status(503).json({ error: 'Set TASTY_SESSION_TOKEN to enable live chains.' });

  try {
    const upstream = await fetch(`${API_BASE}/option-chains/${encodeURIComponent(symbol)}`, {
      headers: { Authorization: token, 'Accept-Version': process.env.TASTY_ACCEPT_VERSION || '20250715' }
    });
    if (!upstream.ok) return response.status(upstream.status).json({ error: 'Tastytrade request failed.' });
    const payload = await upstream.json();
    // Instrument metadata is returned here. Subscribe to DXLink separately for live bid/ask/Greeks,
    // then normalize those updates into the row format expected by the browser.
    return response.status(200).json({ source: 'Tastytrade chain metadata', instruments: payload.data?.items || [] });
  } catch (error) { return response.status(502).json({ error: error.message }); }
}
