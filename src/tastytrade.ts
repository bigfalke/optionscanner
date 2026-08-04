import type { TastytradeConfig } from './config.js';

export type TastytradeEnvelope<T> = { data: T };
export type TastytradeUser = { email: string; username: string; 'external-id': string };
type SessionResponse = { user: TastytradeUser; 'session-token': string };

export type TastytradeAccount = {
  'account-number': string;
  nickname: string;
  'account-type-name': string;
};

export type AccountList = { items: Array<{ account: TastytradeAccount; 'authority-level': string }> };

export type Position = {
  symbol: string;
  'instrument-type': string;
  'underlying-symbol': string;
  quantity: string;
  'quantity-direction': string;
};

export type Positions = { items: Position[] };
export type AccountBalance = Record<string, string | number | boolean | null>;
export type AccountBalances = { items?: AccountBalance[] } & AccountBalance;

export type OptionStrike = {
  'strike-price': string;
  call?: string;
  put?: string;
  'call-streamer-symbol'?: string;
  'put-streamer-symbol'?: string;
};

export type OptionExpiration = {
  'expiration-date': string;
  'days-to-expiration': number;
  strikes: OptionStrike[];
};

export type NestedOptionChain = {
  'underlying-symbol': string;
  expirations: OptionExpiration[];
};

export class TastytradeApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export class TastytradeClient {
  private token?: string;
  private user?: TastytradeUser;

  constructor(private readonly config: TastytradeConfig) {
    this.token = config.token;
  }

  isConfigured(): boolean {
    return Boolean(this.token);
  }

  connection(): { configured: boolean; user?: TastytradeUser } {
    return this.user ? { configured: this.isConfigured(), user: this.user } : { configured: this.isConfigured() };
  }

  async login(login: string, password: string): Promise<TastytradeUser> {
    const upstream = await fetch(`${this.config.apiBase}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': this.config.userAgent, Accept: 'application/json' },
      body: JSON.stringify({ login, password, 'remember-me': false })
    });
    if (!upstream.ok) throw new TastytradeApiError(upstream.status, 'Tastytrade sign-in was not accepted. Check the sandbox credentials and try again.');
    const session = (await upstream.json() as TastytradeEnvelope<SessionResponse>).data;
    this.token = session['session-token'];
    this.user = session.user;
    return session.user;
  }

  logout(): void {
    this.token = this.config.token;
    this.user = undefined;
  }

  async accounts(): Promise<AccountList> {
    return this.get('/customers/me/accounts');
  }

  async balances(accountNumber: string): Promise<AccountBalances> {
    return this.get(`/accounts/${encodeURIComponent(accountNumber)}/balances`);
  }

  async positions(accountNumber: string): Promise<Positions> {
    return this.get(`/accounts/${encodeURIComponent(accountNumber)}/positions`);
  }

  async optionChain(symbol: string): Promise<{ items: NestedOptionChain[] }> {
    return this.get(`/option-chains/${encodeURIComponent(symbol)}/nested`);
  }

  private async get<T>(path: string): Promise<T> {
    if (!this.token) throw new TastytradeApiError(503, 'Tastytrade is not connected. Sign in with sandbox credentials or set a server-side token.');

    const headers: Record<string, string> = {
      Authorization: this.token,
      'User-Agent': this.config.userAgent,
      Accept: 'application/json'
    };
    if (this.config.acceptVersion) headers['Accept-Version'] = this.config.acceptVersion;

    const upstream = await fetch(`${this.config.apiBase}${path}`, { headers });
    if (!upstream.ok) {
      throw new TastytradeApiError(upstream.status, `Tastytrade request failed with status ${upstream.status}.`);
    }
    return (await upstream.json() as TastytradeEnvelope<T>).data;
  }
}
