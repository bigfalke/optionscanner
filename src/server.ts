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

async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 8_192) throw new TastytradeApiError(413, 'Request body is too large.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>; }
  catch { throw new TastytradeApiError(400, 'Request body must be valid JSON.'); }
}

function accountNumberFrom(pathname: string, resource: 'balances' | 'positions'): string | undefined {
  const match = pathname.match(new RegExp(`^/api/tasty/accounts/([A-Za-z0-9-]+)/${resource}$`));
  return match?.[1];
}

async function handleApi(request: IncomingMessage, response: ServerResponse, url: URL): Promise<boolean> {
  const { pathname, searchParams } = url;
  if (pathname === '/api/health') {
    json(response, 200, { service: 'strikeboard', ...client.connection(), environment: getTastytradeConfig().apiBase });
    return true;
  }
  try {
    if (request.method === 'POST' && pathname === '/api/tasty/session') {
      const body = await readJsonBody(request);
      const login = typeof body.login === 'string' ? body.login.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!login || !password) { json(response, 400, { error: 'Enter a sandbox username/email and password.' }); return true; }
      const user = await client.login(login, password);
      json(response, 200, { connected: true, user });
      return true;
    }
    if (request.method === 'DELETE' && pathname === '/api/tasty/session') {
      client.logout();
      json(response, 200, { connected: false });
      return true;
    }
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
  if (await handleApi(request, response, url)) return;
  if (request.method !== 'GET') { json(response, 405, { error: 'Method not allowed.' }); return; }
  serveStatic(response, url.pathname);
});

server.listen(port, '127.0.0.1', () => console.log(`Strikeboard is running at http://localhost:${port}`));
