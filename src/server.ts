import { createReadStream, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { getTastytradeConfig, port } from './config.js';
import { TastytradeApiError, TastytradeClient } from './tastytrade.js';

const publicRoot = process.cwd();
const client = new TastytradeClient(getTastytradeConfig());
const mimeTypes: Record<string, string> = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

function json(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

function accountNumberFrom(pathname: string, resource: 'balances' | 'positions'): string | undefined {
  const match = pathname.match(new RegExp(`^/api/tasty/accounts/([A-Za-z0-9-]+)/${resource}$`));
  return match?.[1];
}

async function handleApi(request: IncomingMessage, response: ServerResponse, url: URL): Promise<boolean> {
  const { pathname, searchParams } = url;
  if (pathname === '/api/health') {
    json(response, 200, { service: 'strikeboard', tastytradeConfigured: client.isConfigured(), environment: getTastytradeConfig().apiBase });
    return true;
  }
  try {
    if (pathname === '/api/tasty/accounts') { json(response, 200, await client.accounts()); return true; }
    const balancesAccount = accountNumberFrom(pathname, 'balances');
    if (balancesAccount) { json(response, 200, await client.balances(balancesAccount)); return true; }
    const positionsAccount = accountNumberFrom(pathname, 'positions');
    if (positionsAccount) { json(response, 200, await client.positions(positionsAccount)); return true; }
    if (pathname === '/api/tasty/chain' || pathname === '/api/chain') {
      const symbol = (searchParams.get('symbol') || 'SPY').toUpperCase();
      if (!/^[A-Z.]{1,12}$/.test(symbol)) { json(response, 400, { error: 'Provide a valid underlying symbol.' }); return true; }
      json(response, 200, { source: 'Tastytrade option-chain metadata', chain: await client.optionChain(symbol) });
      return true;
    }
    return false;
  } catch (error) {
    const status = error instanceof TastytradeApiError ? error.status : 502;
    json(response, status, { error: error instanceof Error ? error.message : 'Unexpected server error.' });
    return true;
  }
}

function serveStatic(response: ServerResponse, pathname: string): void {
  const requested = pathname === '/' ? '/index.html' : pathname;
  const filePath = normalize(join(publicRoot, requested));
  if (!filePath.startsWith(publicRoot) || !existsSync(filePath)) { json(response, 404, { error: 'Not found.' }); return; }
  response.writeHead(200, { 'Content-Type': `${mimeTypes[extname(filePath)] || 'application/octet-stream'}; charset=utf-8` });
  createReadStream(filePath).pipe(response);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
  if (request.method !== 'GET') { json(response, 405, { error: 'Method not allowed.' }); return; }
  if (await handleApi(request, response, url)) return;
  serveStatic(response, url.pathname);
});

server.listen(port, () => console.log(`Strikeboard is running at http://localhost:${port}`));
