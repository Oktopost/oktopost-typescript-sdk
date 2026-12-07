import { createAuthHeader } from './auth.js';
import { RateLimiter } from './rate-limiter.js';
import { MAX_TIMER_DELAY_MS, retryWithBackoff } from './retry.js';
import {
  OktopostError,
  OktopostTimeoutError,
  OktopostResponseBodyError,
  OktopostHookError,
  OktopostConnectionError,
  OktopostConfigError,
  BODY_EXCERPT_LENGTH,
  errorFromResponse,
  systemErrorCode,
} from './errors.js';
import { rememberOrigin } from './unwrap.js';
import { SDK_VERSION } from '../version.js';
import type { OktopostRequestInfo, OktopostResponseInfo } from '../types/common.js';

export interface HttpClientConfig {
  baseUrl: string;
  accountId: string;
  apiKey: string;
  timeout: number;
  maxRetries: number;
  maxRateLimitWaitMs?: number;
  retryWritesOnServerError?: boolean;
  /** The implementation must honor the supplied AbortSignal through the response body read. */
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}

const REQUEST_ID_HEADER = 'x-trace-id';
const STATUSES_WITH_OWN_ERROR = new Set([401, 403, 404, 429]);

/** An HTTP method the Oktopost API accepts. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestOptions {
  /** Parameters encoded into the URL's query string. */
  query?: object;
  /** Parameters sent form-encoded (`application/x-www-form-urlencoded`). Not allowed with GET. */
  body?: object;
}

export class BaseHttpClient {
  private readonly config: HttpClientConfig;
  private readonly authHeader: string;
  private readonly rateLimiter: RateLimiter;
  private readonly fetchFn: typeof globalThis.fetch;

  constructor(config: HttpClientConfig) {
    checkConfig(config);
    this.config = config;
    this.authHeader = createAuthHeader(config.accountId, config.apiKey);
    this.rateLimiter = new RateLimiter();
    this.fetchFn = config.fetch ?? globalThis.fetch.bind(globalThis);
  }

  async get<T>(path: string, query?: object): Promise<T> {
    return this.request<T>('GET', path, { query });
  }

  async post<T>(path: string, body?: object): Promise<T> {
    return this.request<T>('POST', path, { body });
  }

  /**
   * Sends a PUT with `query` on the URL and no body. The API reads parameters only from the query
   * string and a POST form body (PHP fills `$_POST` for a POST only), so it never sees a PUT body.
   * Most updates are a POST to `/resource/:id`, which the API routes to the same update action.
   * `/calendar/custom-events` is the one endpoint that parses a PUT body: use
   * `request('PUT', path, { body })` for it.
   */
  async put<T>(path: string, query?: object): Promise<T> {
    return this.request<T>('PUT', path, { query });
  }

  /**
   * Sends a DELETE with `query` on the URL and no body. The API reads parameters only from the
   * query string and a POST form body, so it never sees a DELETE body.
   */
  async delete<T>(path: string, query?: object): Promise<T> {
    return this.request<T>('DELETE', path, { query });
  }

  /**
   * Sends `options.query` on the URL and `options.body` form-encoded. The API reads parameters
   * only from the query string and a POST form body; `/calendar/custom-events` is the one
   * endpoint that also parses a PUT body, which is what `request('PUT', path, { body })` is for.
   * A GET with a body is rejected with an `OktopostError` before anything is sent.
   */
  async request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
    const { query, body } = options;
    if (body && method === 'GET') {
      throw new OktopostError(
        `A GET cannot carry a body: send the parameters of GET ${path} as query`,
      );
    }
    const url = this.buildUrl(path, query);

    return retryWithBackoff(
      async () => {
        await this.rateLimiter.acquire();

        const controller = new AbortController();
        const headers: Record<string, string> = {
          Authorization: this.authHeader,
          Accept: 'application/json',
          'User-Agent': `oktopost-node/${SDK_VERSION}`,
        };

        const fetchOptions: RequestInit = {
          method,
          headers,
          signal: controller.signal,
        };

        let encodedBody: string | undefined;

        if (body) {
          headers['Content-Type'] = 'application/x-www-form-urlencoded';
          encodedBody = this.encodeFormBody(body);
          fetchOptions.body = encodedBody;
        }

        try {
          this.config.onRequest?.({
            method,
            url,
            headers: { ...headers },
            body: encodedBody,
          });
        } catch (error) {
          throw new OktopostHookError(
            'onRequest',
            `The onRequest hook failed for ${method} ${path}`,
            undefined,
            {
              cause: error,
            },
          );
        }

        const startTime = Date.now();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

        try {
          let response: Response;
          try {
            response = await this.fetchFn(url, fetchOptions);
          } catch (error) {
            if (controller.signal.aborted) {
              throw this.timeoutError(method, path, undefined, error);
            }
            throw connectionError(method, path, error);
          }

          return await this.handleResponse<T>(
            response,
            method,
            path,
            Date.now() - startTime,
            controller.signal,
          );
        } finally {
          clearTimeout(timeoutId);
        }
      },
      {
        maxRetries: this.config.maxRetries,
        maxRateLimitWaitMs: this.config.maxRateLimitWaitMs ?? undefined,
        idempotent: method === 'GET',
        retryWritesOnServerError: this.config.retryWritesOnServerError ?? undefined,
      },
    );
  }

  private async handleResponse<T>(
    response: Response,
    method: string,
    path: string,
    durationMs: number,
    signal: AbortSignal,
  ): Promise<T> {
    const { status } = response;
    const requestId = readRequestId(response);
    const hasOwnError = STATUSES_WITH_OWN_ERROR.has(status);

    let text: string;
    try {
      text = await response.text();
    } catch (error) {
      if (!hasOwnError) {
        throw signal.aborted
          ? this.timeoutError(method, path, status, error, requestId)
          : new OktopostResponseBodyError(
              `Failed to read the response body of ${method} ${path} (status ${status})`,
              status,
              { cause: error, requestId },
            );
      }
      text = '';
    }

    const data = parseJson(text) as (T & { Result?: boolean }) | undefined;

    if (hasOwnError) {
      throw errorFromResponse({
        statusCode: status,
        body: data,
        text,
        retryAfter: status === 429 ? response.headers.get('retry-after') : undefined,
        requestId,
      });
    }

    if (data === undefined) {
      const excerpt = text.trim().slice(0, BODY_EXCERPT_LENGTH);
      throw new OktopostError(
        `Failed to parse JSON response from ${method} ${path} (status ${status})` +
          (excerpt === '' ? '' : `: ${excerpt}`),
        status,
        { requestId },
      );
    }

    const { onResponse } = this.config;
    if (onResponse) {
      let info: OktopostResponseInfo;
      try {
        info = {
          status,
          headers: Object.fromEntries(response.headers.entries()),
          body: data,
          durationMs,
        };
      } catch (error) {
        throw new OktopostError(
          `Failed to read the response headers of ${method} ${path} (status ${status})`,
          status,
          { cause: error, requestId },
        );
      }
      try {
        onResponse(info);
      } catch (error) {
        throw new OktopostHookError(
          'onResponse',
          `The onResponse hook failed for ${method} ${path} (status ${status})`,
          status,
          { cause: error, requestId },
        );
      }
    }

    if (data.Result === false || !response.ok) {
      throw errorFromResponse({ statusCode: status, body: data, requestId });
    }

    rememberOrigin(data, method, path, status, requestId);
    return data;
  }

  private timeoutError(
    method: string,
    path: string,
    statusCode: number | undefined,
    cause: unknown,
    requestId?: string,
  ): OktopostTimeoutError {
    return new OktopostTimeoutError(
      `Request to ${method} ${path} timed out after ${this.config.timeout}ms`,
      statusCode,
      { cause, requestId },
    );
  }

  private buildUrl(path: string, query?: object): string {
    const url = new URL(`${this.config.baseUrl}${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        this.appendEncoded(url.searchParams, key, value);
      }
    }
    return url.toString();
  }

  private encodeFormBody(data: object): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(data)) {
      this.appendEncoded(params, key, value);
    }
    return params.toString();
  }

  private appendEncoded(params: URLSearchParams, key: string, value: unknown): void {
    if (value === undefined || value === null) {
      return;
    }

    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) {
        if (item !== null && typeof item === 'object') {
          this.appendEncoded(params, `${key}[${index}]`, item);
        } else {
          this.appendEncoded(params, `${key}[]`, item);
        }
      }
      return;
    }

    if (typeof value === 'object') {
      for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
        this.appendEncoded(params, `${key}[${childKey}]`, childValue);
      }
      return;
    }

    params.append(key, String(value));
  }
}

function parseJson(text: string): object | undefined {
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function readRequestId(response: Response): string | undefined {
  try {
    return response.headers.get(REQUEST_ID_HEADER) || undefined;
  } catch {
    return undefined;
  }
}

function connectionError(method: string, path: string, cause: unknown): OktopostConnectionError {
  const reason = cause instanceof Error ? cause.message : String(cause);
  const code = systemErrorCode(cause);
  return new OktopostConnectionError(
    `Request to ${method} ${path} got no response: ${reason}${code === undefined ? '' : ` (${code})`}`,
    { cause },
  );
}

function checkConfig(config: HttpClientConfig): void {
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

/** The value of a rejected option, for its error message. */
export function describeValue(value: unknown): string {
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
