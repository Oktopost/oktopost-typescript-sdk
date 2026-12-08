import { OktopostConfigError } from './errors.js';

export interface OktopostRequestInfo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

export interface OktopostResponseInfo {
  status: number;
  headers: Record<string, string>;
  body: unknown;
  durationMs: number;
}

/**
 * Client options. The constructor throws `OktopostConfigError` for a missing or invalid one,
 * before any request is sent. `null` counts as not set.
 */
export interface OktopostConfig {
  accountId: string;
  apiKey: string;
  region?: 'us' | 'eu';
  /**
   * An absolute http or https URL, without credentials, query or fragment, such as
   * `https://api.oktopost.com/v2`. Trailing slashes are removed and `/v2` is not added. Overrides
   * `region`, which is then not checked.
   */
  baseUrl?: string;
  /**
   * Milliseconds one attempt may take, reading the response body included: a number from 1 to
   * 2147483647, the longest delay Node.js timers support (a longer one fires after 1 ms). Default
   * 30000. Node's built-in `fetch` gives up on its own after 300 s without headers, which this
   * client reports as `OktopostConnectionError`, or 300 s without body data, reported as
   * `OktopostResponseBodyError`; a longer `timeout` does not extend those.
   */
  timeout?: number;
  /** How many times a request may be sent again: a whole number, 0 or more. Default 3. */
  maxRetries?: number;
  /**
   * The longest `Retry-After` wait, in milliseconds, before a rate-limited request is sent again:
   * a number, 0 or more. `0` turns waiting off; `Infinity` waits as long as a Node.js timer can,
   * 2147483647 ms, and a longer `Retry-After` throws `OktopostRateLimitError`. Default 60000.
   */
  maxRateLimitWaitMs?: number;
  /**
   * Send a POST, PUT or DELETE again after a 5xx answer, as a GET is. Default `false`: the API can
   * answer 5xx after it has saved the write (a post it created, an integration action it ran), so
   * sending it again can repeat the write. Turn it on only when every write this client sends is
   * safe to repeat. With or without this option, a write is still sent again when the connection
   * was never opened, and after any rate-limit answer (`OktopostRateLimitError`) whose
   * `Retry-After` fits `maxRateLimitWaitMs`.
   */
  retryWritesOnServerError?: boolean;
  /**
   * The implementation should honor the supplied AbortSignal through the response body read, so a
   * request that times out is cancelled. One that does not is abandoned at `timeout`: the call
   * rejects with `OktopostTimeoutError` and ignores what that fetch does later. An error it throws
   * on its own, an `AbortError` or `TimeoutError` included, is reported as
   * `OktopostConnectionError`; only the client's own `timeout` gives `OktopostTimeoutError`.
   * Without it, the client calls `globalThis.fetch` as it is at the time of each request, and a
   * request throws `OktopostConfigError` when there is none.
   */
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}

export interface HttpClientConfig {
  baseUrl: string;
  accountId: string;
  apiKey: string;
  timeout: number;
  maxRetries: number;
  maxRateLimitWaitMs?: number;
  retryWritesOnServerError?: boolean;
  /**
   * The implementation should honor the supplied AbortSignal through the response body read; one
   * that does not is abandoned at `timeout`.
   */
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}

// Node.js treats a setTimeout delay above this limit as 1 ms.
export const MAX_TIMER_DELAY_MS = 2_147_483_647;

const BASE_URLS = {
  us: 'https://api.oktopost.com/v2',
  eu: 'https://eu-api.oktopost.com/v2',
};

const DEFAULTS = {
  region: 'us',
  timeout: 30_000,
  maxRetries: 3,
  maxRateLimitWaitMs: 60_000,
  retryWritesOnServerError: false,
  retryBaseDelayMs: 1_000,
} as const;

export interface TransportConfig {
  baseUrl: string;
  timeout: number;
  maxRetries: number;
  maxRateLimitWaitMs: number;
  retryWritesOnServerError: boolean;
  retryBaseDelayMs: number;
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}

export function resolveClientConfig(config: OktopostConfig): HttpClientConfig {
  if (typeof config !== 'object' || config === null) {
    throw new OktopostConfigError('The client needs a config object with accountId and apiKey');
  }
  if (!config.accountId) {
    throw new OktopostConfigError('accountId is required');
  }
  if (!config.apiKey) {
    throw new OktopostConfigError('apiKey is required');
  }
  return {
    baseUrl: config.baseUrl ?? regionBaseUrl(config.region ?? DEFAULTS.region),
    accountId: config.accountId,
    apiKey: config.apiKey,
    timeout: config.timeout ?? DEFAULTS.timeout,
    maxRetries: config.maxRetries ?? DEFAULTS.maxRetries,
    maxRateLimitWaitMs: config.maxRateLimitWaitMs,
    retryWritesOnServerError: config.retryWritesOnServerError,
    fetch: config.fetch,
    onRequest: config.onRequest,
    onResponse: config.onResponse,
  };
}

export function resolveTransportConfig(config: HttpClientConfig): TransportConfig {
  checkTransportConfig(config);
  return {
    baseUrl: config.baseUrl.replace(/\/+$/, ''),
    timeout: config.timeout,
    maxRetries: config.maxRetries,
    maxRateLimitWaitMs: config.maxRateLimitWaitMs ?? DEFAULTS.maxRateLimitWaitMs,
    retryWritesOnServerError: config.retryWritesOnServerError ?? DEFAULTS.retryWritesOnServerError,
    retryBaseDelayMs: DEFAULTS.retryBaseDelayMs,
    fetch: config.fetch ?? undefined,
    onRequest: config.onRequest ?? undefined,
    onResponse: config.onResponse ?? undefined,
  };
}

export function globalFetch(): typeof globalThis.fetch {
  if (typeof globalThis.fetch !== 'function') {
    throw new OktopostConfigError('This runtime has no global fetch: pass the fetch option');
  }
  return globalThis.fetch;
}

function regionBaseUrl(region: unknown): string {
  if (typeof region !== 'string' || !Object.hasOwn(BASE_URLS, region)) {
    throw new OktopostConfigError(`region must be 'us' or 'eu', got ${describeValue(region)}`);
  }
  return BASE_URLS[region as keyof typeof BASE_URLS];
}

function checkTransportConfig(config: HttpClientConfig): void {
  const { timeout, maxRetries, maxRateLimitWaitMs } = config;
  checkBaseUrl(config.baseUrl);
  checkOption(
    'timeout',
    timeout,
    Number.isFinite(timeout) && timeout >= 1 && timeout <= MAX_TIMER_DELAY_MS,
    `a number of milliseconds from 1 to ${MAX_TIMER_DELAY_MS}`,
  );
  checkOption(
    'maxRetries',
    maxRetries,
    Number.isSafeInteger(maxRetries) && maxRetries >= 0,
    'a whole number, 0 or more',
  );
  if (maxRateLimitWaitMs != null) {
    checkOption(
      'maxRateLimitWaitMs',
      maxRateLimitWaitMs,
      typeof maxRateLimitWaitMs === 'number' && maxRateLimitWaitMs >= 0,
      'a number of milliseconds, 0 or more (0 turns waiting off)',
    );
  }
  checkType('retryWritesOnServerError', config.retryWritesOnServerError, 'boolean');
  checkType('fetch', config.fetch, 'function');
  checkType('onRequest', config.onRequest, 'function');
  checkType('onResponse', config.onResponse, 'function');
}

function checkBaseUrl(baseUrl: unknown): void {
  const url = typeof baseUrl === 'string' && URL.canParse(baseUrl) ? new URL(baseUrl) : undefined;
  const usable =
    url !== undefined &&
    (url.protocol === 'https:' || url.protocol === 'http:') &&
    url.username === '' &&
    url.password === '' &&
    !/[?#]/.test(baseUrl as string);
  if (!usable) {
    throw new OktopostConfigError(
      'baseUrl must be an absolute http or https URL without credentials, query or fragment',
    );
  }
}

function checkOption(option: string, value: unknown, valid: boolean, expected: string): void {
  if (!valid) {
    throw new OktopostConfigError(`${option} must be ${expected}, got ${describeValue(value)}`);
  }
}

function checkType(option: string, value: unknown, type: 'boolean' | 'function'): void {
  checkOption(option, value, value == null || typeof value === type, `a ${type}`);
}

function describeValue(value: unknown): string {
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'object' && value !== null) {
    return Array.isArray(value) ? 'an array' : 'an object';
  }
  return typeof value === 'function' || typeof value === 'symbol'
    ? `a ${typeof value}`
    : String(value);
}
