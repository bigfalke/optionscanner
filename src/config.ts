export type TastytradeConfig = {
  apiBase: string;
  token?: string;
  userAgent: string;
  acceptVersion?: string;
};

function withoutTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export function getTastytradeConfig(): TastytradeConfig {
  return {
    apiBase: withoutTrailingSlash(process.env.TASTY_API_BASE || 'https://api.cert.tastyworks.com'),
    token: process.env.TASTY_ACCESS_TOKEN || process.env.TASTY_SESSION_TOKEN,
    userAgent: process.env.TASTY_USER_AGENT || 'strikeboard/0.1.0',
    acceptVersion: process.env.TASTY_ACCEPT_VERSION
  };
}

export const port = Number(process.env.PORT || 3000);
