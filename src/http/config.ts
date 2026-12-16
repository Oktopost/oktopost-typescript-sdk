import { describeValue } from './describe-value.js';
import { OktopostConfigError } from './errors.js';

/** What `onRequest` receives before each attempt of a call is sent, retries included. */
export interface OktopostRequestInfo {
  method: string;
  url: string;
  /** Every header sent but `Authorization`, which carries the credentials. */
  headers: Record<string, string>;
  /** As sent, with any password in it: do not log it whole. */
  body?: string;
  /** 1 for the first send of the call, 2 for the next, and so on. */
  attempt: number;
}

/**
 * What `onResponse` receives for every response whose body was read, whatever its status: a
 * success, an error status (a 401, 404, 429, the plan limit or a 5xx) or a body that is not JSON.
 * An attempt that got no response, or whose body could not be read, does not reach `onResponse`. The
 * error the call throws, or the next attempt's `onRequest`, shows it.
 */
export interface OktopostResponseInfo {
  status: number;
  headers: Record<string, string>;
  /**
   * The body parsed as JSON; its text when it is not a JSON object or array. It is the hook's own
   * copy: changing it changes neither what the call returns nor whether it throws, which is decided
   * before the hook runs.
   */
  body: unknown;
  /** Milliseconds from sending the request to its response headers. */
  durationMs: number;
  /** The `attempt` of the request this response answers. */
  attempt: number;
}

/**
 * Client options. The constructor throws `OktopostConfigError` for a missing or invalid one,
 * before any request is sent. An option that is `undefined` or `null` counts as not set.
 */
export interface OktopostConfig {
  /**
   * With `apiKey`, from My Profile > API in Oktopost. The calls run as the user of the key, with
   * the permissions of that user.
   */
  accountId: string;
  apiKey: string;
  /**
   * The data center that hosts the account: `us`, the default, or `eu`. The other one does not know
   * the account and answers 401.
   */
  region?: 'us' | 'eu' | undefined;
  /**
   * The address of the API with its version, such as `https://api.oktopost.com/v2`. It must end
   * with `/v2`: the client appends paths such as `/me` to it and adds no version of its own, so
   * without it the calls go to addresses the API does not have. Overrides `region`, which is then
   * not checked.
   *
   * An absolute https URL, without credentials, query, fragment or white space; plain http only for
   * `localhost`, `127.0.0.1` or `[::1]`, since every request carries the credentials. Trailing
   * slashes are removed.
   */
  baseUrl?: string | undefined;
  /**
   * Milliseconds one attempt may take, reading the response body included: a number from 1 to
   * 2147483647, the longest delay Node.js timers support (a longer one fires after 1 ms). Default
   * 30000. Node's built-in `fetch` gives up on its own after 300 s without headers, which this
   * client reports as `OktopostConnectionError`, or 300 s without body data, reported as
   * `OktopostResponseBodyError`; a longer `timeout` does not extend those. A call's own `timeout`
   * (`CallOptions`) replaces it for that call.
   */
  timeout?: number | undefined;
  /** How many times a request may be sent again: a whole number, 0 or more. Default 3. */
  maxRetries?: number | undefined;
  /**
   * The longest `Retry-After` wait, in milliseconds, before a rate-limited request is sent again: a
   * number, 0 or more. `0` turns waiting off; `Infinity` waits as long as a Node.js timer can,
   * 2147483647 ms, and a longer `Retry-After` throws `OktopostRateLimitError`. Default 60000. The
   * API sends no `Retry-After` with its limits, so a limit it answers with throws at once whatever
   * this is set to; it matters when something between the client and the API sends one.
   */
  maxRateLimitWaitMs?: number | undefined;
  /**
   * Send a POST, PUT or DELETE again after a 5xx answer, as a GET is. Default `false`: the API can
   * answer 5xx after it has saved the write (a post it created, an integration action it ran), so
   * sending it again can repeat the write. Turn it on only when every write this client sends is
   * safe to repeat. With or without this option, a write is still sent again when the connection
   * was never opened, and after any rate-limit answer (`OktopostRateLimitError`) whose
   * `Retry-After` fits `maxRateLimitWaitMs`.
   */
  retryWritesOnServerError?: boolean | undefined;
  /**
   * Share one throttle with the other clients in this process that send to the same account and
   * `baseUrl` (README, Retry & Rate Limiting). Default `true`: the clients of a process usually
   * share an IP address, and the API blocks an address for 15 minutes after 120 calls in 5 seconds.
   * `false` gives this client a throttle of its own, with the same spacing and rates, as in 2.x: for
   * a test suite whose clients of one account must not wait for each other, or for calls that are
   * throttled elsewhere.
   */
  shareThrottle?: boolean | undefined;
  /**
   * The implementation should honor the supplied AbortSignal through the response body read, so a
   * request that times out or is aborted is cancelled. One that does not is abandoned all the same,
   * at the attempt's timeout (the client's `timeout`, or the call's own) or when the call's
   * `signal` aborts: the call rejects with `OktopostTimeoutError` or `OktopostAbortError` and
   * ignores what that fetch does later. An error it throws on its own, an `AbortError` or
   * `TimeoutError` included, is reported as `OktopostConnectionError`, or as `OktopostAbortError`
   * once the call's `signal` has aborted; only the attempt's timeout gives `OktopostTimeoutError`.
   *
   * It must resolve to a `Response`, or an object with a numeric `status` and a `text()` method that
   * resolves to a string. It must also honor `redirect: 'manual'` and resolve to a redirect as it
   * is: one that follows it can turn a write into a GET, or send it on to another address. The call
   * throws `OktopostConfigError`, and is not sent again, for anything else and for a response whose
   * `redirected` is `true`.
   *
   * Without it, the client calls `globalThis.fetch` as it is at the time of each request, and a
   * request throws `OktopostConfigError` when there is none.
   */
  fetch?: typeof globalThis.fetch | undefined;
  /**
   * Called before each attempt is sent, retries included. An error it throws fails the call with
   * `OktopostHookError`, which is not sent again. The client calls the hook synchronously and does
   * not wait for a promise it returns, so an `async` hook must handle its own rejection: an
   * unhandled one ends a Node.js process by default.
   */
  onRequest?: ((info: OktopostRequestInfo) => void) | undefined;
  /**
   * Called for every response whose body was read, whatever its status (`OktopostResponseInfo`).
   * An error it throws fails the call with `OktopostHookError`, which is not sent again. The client
   * calls the hook synchronously and does not wait for a promise it returns, so an `async` hook
   * must handle its own rejection: an unhandled one ends a Node.js process by default.
   */
  onResponse?: ((info: OktopostResponseInfo) => void) | undefined;
}

export interface HttpClientConfig {
  baseUrl: string;
  accountId: string;
  apiKey: string;
  timeout: number;
  maxRetries: number;
  maxRateLimitWaitMs?: number;
  retryWritesOnServerError?: boolean;
  shareThrottle?: boolean;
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
  shareThrottle: true,
  retryBaseDelayMs: 1_000,
} as const;

export interface TransportConfig {
  baseUrl: string;
  timeout: number;
  maxRetries: number;
  maxRateLimitWaitMs: number;
  retryWritesOnServerError: boolean;
  shareThrottle: boolean;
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
  checkCredential('accountId', config.accountId);
  checkCredential('apiKey', config.apiKey);
  return {
    baseUrl: config.baseUrl ?? regionBaseUrl(config.region ?? DEFAULTS.region),
    accountId: config.accountId,
    apiKey: config.apiKey,
    timeout: config.timeout ?? DEFAULTS.timeout,
    maxRetries: config.maxRetries ?? DEFAULTS.maxRetries,
    maxRateLimitWaitMs: config.maxRateLimitWaitMs,
    retryWritesOnServerError: config.retryWritesOnServerError,
    shareThrottle: config.shareThrottle,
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
    shareThrottle: config.shareThrottle ?? DEFAULTS.shareThrottle,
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

function checkCredential(option: string, value: string): void {
  if (typeof value !== 'string') {
    throw new OktopostConfigError(`${option} must be a string`);
  }
  if (/^\s|\s$/.test(value)) {
    throw new OktopostConfigError(`${option} must not start or end with white space`);
  }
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
  checkTimeout('timeout', timeout);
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
  checkType('shareThrottle', config.shareThrottle, 'boolean');
  checkType('fetch', config.fetch, 'function');
  checkType('onRequest', config.onRequest, 'function');
  checkType('onResponse', config.onResponse, 'function');
}

export function checkTimeout(option: string, timeout: unknown): void {
  checkOption(
    option,
    timeout,
    typeof timeout === 'number' &&
      Number.isFinite(timeout) &&
      timeout >= 1 &&
      timeout <= MAX_TIMER_DELAY_MS,
    `a number of milliseconds from 1 to ${MAX_TIMER_DELAY_MS}`,
  );
}

const PLAIN_HTTP_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

function checkBaseUrl(baseUrl: unknown): void {
  const url = typeof baseUrl === 'string' && URL.canParse(baseUrl) ? new URL(baseUrl) : undefined;
  const usable =
    url !== undefined &&
    (url.protocol === 'https:' ||
      (url.protocol === 'http:' && PLAIN_HTTP_HOSTS.includes(url.hostname))) &&
    url.username === '' &&
    url.password === '' &&
    !/[?#\s]/.test(baseUrl as string);
  if (!usable) {
    throw new OktopostConfigError(
      'baseUrl must be an absolute https URL without credentials, query, fragment or white space ' +
        '(http only for localhost, 127.0.0.1 or [::1])',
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
