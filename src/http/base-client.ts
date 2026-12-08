import { createAuthHeader } from './auth.js';
import { RateLimiter } from './rate-limiter.js';
import { retryWithBackoff } from './retry.js';
import {
  globalFetch,
  resolveTransportConfig,
  type HttpClientConfig,
  type OktopostRequestInfo,
  type OktopostResponseInfo,
  type TransportConfig,
} from './config.js';
import {
  OktopostError,
  OktopostTimeoutError,
  OktopostResponseBodyError,
  OktopostHookError,
  OktopostConnectionError,
  BODY_EXCERPT_LENGTH,
  errorFromResponse,
  hasOwnErrorClass,
  systemErrorCode,
} from './errors.js';
import { SDK_VERSION } from '../version.js';

const REQUEST_ID_HEADER = 'x-trace-id';
const RETRY_AFTER_HEADER = 'retry-after';

/** An HTTP method the Oktopost API accepts. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestOptions {
  /** Parameters encoded into the URL's query string. */
  query?: object;
  /** Parameters sent form-encoded (`application/x-www-form-urlencoded`). Not allowed with GET. */
  body?: object;
}

interface ResponseOrigin {
  /** `METHOD path`, such as `GET /user/00A000000000001`. */
  request: string;
  statusCode: number;
  /** The response's `X-Trace-ID` header. */
  requestId?: string;
}

export interface ApiResponse<B> extends ResponseOrigin {
  body: B;
}

export class BaseHttpClient {
  private readonly config: Omit<TransportConfig, 'fetch'>;
  private readonly authHeader: string;
  private readonly rateLimiter: RateLimiter;
  private readonly fetchFn: typeof globalThis.fetch | undefined;

  constructor(config: HttpClientConfig) {
    const { fetch, ...settings } = resolveTransportConfig(config);
    this.config = settings;
    this.authHeader = createAuthHeader(config.accountId, config.apiKey);
    this.rateLimiter = new RateLimiter();
    this.fetchFn = fetch;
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
   * `path` starts with `/`, as in `/post`. A GET with a body, or a path without the leading `/`, is
   * rejected with an `OktopostError` before anything is sent.
   */
  async request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
    return (await this.send<T>(method, path, options)).body;
  }

  /** @internal */
  async send<B>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
  ): Promise<ApiResponse<B>> {
    const { query, body } = options;
    if (!path.startsWith('/')) {
      throw new OktopostError(
        `Cannot send ${method} ${path}: the path must start with /, since it is appended to baseUrl`,
      );
    }
    if (body && method === 'GET') {
      throw new OktopostError(
        `A GET cannot carry a body: send the parameters of GET ${path} as query`,
      );
    }
    const fetch = this.fetchFn ?? globalFetch();
    const request = `${method} ${path}`;
    const url = this.buildUrl(path, query, request);
    const encodedBody = body ? encodeForm(body, request) : undefined;
    const { timeout, maxRetries, retryBaseDelayMs, maxRateLimitWaitMs, retryWritesOnServerError } =
      this.config;

    return retryWithBackoff(
      async () => {
        await this.rateLimiter.acquire();

        const controller = new AbortController();
        const init = requestInit(method, this.authHeader, encodedBody, controller.signal);
        runRequestHook(this.config.onRequest, request, url, init);

        const startTime = Date.now();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        try {
          let response: Response;
          try {
            response = await settleBeforeAbort(fetch(url, init), controller.signal);
          } catch (error) {
            throw controller.signal.aborted
              ? this.timeoutError(request, error)
              : connectionError(request, error);
          }
          return await this.handleResponse<B>(
            response,
            request,
            Date.now() - startTime,
            controller.signal,
          );
        } finally {
          clearTimeout(timeoutId);
        }
      },
      {
        maxRetries,
        baseDelayMs: retryBaseDelayMs,
        maxRateLimitWaitMs,
        idempotent: method === 'GET',
        retryWritesOnServerError,
      },
    );
  }

  private async handleResponse<B>(
    response: Response,
    request: string,
    durationMs: number,
    signal: AbortSignal,
  ): Promise<ApiResponse<B>> {
    const origin: ResponseOrigin = {
      request,
      statusCode: response.status,
      requestId: readHeader(response, REQUEST_ID_HEADER),
    };
    let text = '';
    try {
      text = await settleBeforeAbort(response.text(), signal);
    } catch (error) {
      if (!hasOwnErrorClass(origin.statusCode)) {
        throw signal.aborted
          ? this.timeoutError(request, error, origin)
          : bodyReadError(origin, error);
      }
    }
    const body = parseJson(text);

    if (hasOwnErrorClass(origin.statusCode)) {
      throw errorFromResponse({
        statusCode: origin.statusCode,
        body,
        text,
        retryAfter: readHeader(response, RETRY_AFTER_HEADER),
        requestId: origin.requestId,
      });
    }
    if (body === undefined) {
      throw unparsableBodyError(origin, text);
    }
    runResponseHook(this.config.onResponse, response, body, durationMs, origin);
    checkEnvelope(response, body, origin);
    return { ...origin, body: body as B };
  }

  private timeoutError(
    request: string,
    cause: unknown,
    origin?: ResponseOrigin,
  ): OktopostTimeoutError {
    return new OktopostTimeoutError(
      `Request to ${request} timed out after ${this.config.timeout}ms`,
      origin?.statusCode,
      { cause, requestId: origin?.requestId },
    );
  }

  private buildUrl(path: string, query: object | undefined, request: string): string {
    const url = new URL(`${this.config.baseUrl}${path}`);
    if (query) {
      appendParams(url.searchParams, query, request);
    }
    return url.toString();
  }
}

function encodeForm(body: object, request: string): string {
  const form = new URLSearchParams();
  appendParams(form, body, request);
  return form.toString();
}

/**
 * Appends `params` in the API's bracket notation (`ids[]=a`, `users[0][email]=b`), skipping `null`
 * and `undefined`. Throws an `OktopostError` naming the parameter for a value it cannot send.
 */
function appendParams(target: URLSearchParams, params: object, request: string): void {
  const append = (key: string, value: unknown, path: string): void => {
    if (value === undefined || value === null) {
      return;
    }
    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) {
        const itemKey = item !== null && typeof item === 'object' ? `${key}[${index}]` : `${key}[]`;
        append(itemKey, item, `${path}[${index}]`);
      }
      return;
    }
    if (typeof value === 'object') {
      if (!isPlainObject(value)) {
        throw unsendableError(path, request, value);
      }
      for (const [childKey, childValue] of Object.entries(value)) {
        append(`${key}[${childKey}]`, childValue, `${path}.${childKey}`);
      }
      return;
    }
    if (!isSendableScalar(value)) {
      throw unsendableError(path, request, value);
    }
    target.append(key, String(value));
  };

  if (!Array.isArray(params) && !isPlainObject(params)) {
    throw unsendableError('params', request, params);
  }
  for (const [key, value] of Object.entries(params)) {
    append(key, value, `params.${key}`);
  }
}

function isPlainObject(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return (
    prototype === null ||
    prototype === Object.prototype ||
    Object.getPrototypeOf(prototype as object) === null
  );
}

function isSendableScalar(value: unknown): boolean {
  return (
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function unsendableError(path: string, request: string, value: unknown): OktopostError {
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return new OktopostError(
      `Cannot send ${path} of ${request}, which is a Date: pass the date string or Unix time ` +
        "the parameter's type names",
    );
  }
  if (typeof value === 'number') {
    return new OktopostError(
      `Cannot send ${path} of ${request}, which is ${value}: pass a finite number`,
    );
  }
  return new OktopostError(
    `Cannot send ${path} of ${request}, which is ${describeUnsendable(value)}: pass a string, ` +
      'a finite number, a bigint, a boolean, or an array or plain object of those',
  );
}

function describeUnsendable(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return `a ${typeof value}`;
  }
  const name: unknown = (value as { constructor?: { name?: unknown } }).constructor?.name;
  return typeof name === 'string' && name !== ''
    ? `an instance of ${name}`
    : 'an object that is not a plain object';
}

/**
 * Settles as `pending` does, unless `signal` aborts and `pending` has not settled by the next
 * macrotask: then it rejects with `signal.reason`, and `pending` settles unobserved. A fetch that
 * honors the signal rejects within that time, so its own error is kept.
 */
function settleBeforeAbort<T>(pending: T | PromiseLike<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let giveUpTimer: ReturnType<typeof setTimeout> | undefined;
    const giveUp = () => {
      giveUpTimer = setTimeout(() => reject(signal.reason), 0);
    };
    const stopWatching = () => {
      signal.removeEventListener('abort', giveUp);
      clearTimeout(giveUpTimer);
    };
    Promise.resolve(pending).then(
      (value) => {
        stopWatching();
        resolve(value);
      },
      (error: unknown) => {
        stopWatching();
        reject(error);
      },
    );
    if (signal.aborted) {
      giveUp();
    } else {
      signal.addEventListener('abort', giveUp, { once: true });
    }
  });
}

interface FormRequestInit {
  method: HttpMethod;
  headers: Record<string, string>;
  body?: string;
  signal: AbortSignal;
}

function requestInit(
  method: HttpMethod,
  authHeader: string,
  encodedBody: string | undefined,
  signal: AbortSignal,
): FormRequestInit {
  const headers: Record<string, string> = {
    Authorization: authHeader,
    Accept: 'application/json',
    'User-Agent': `oktopost-node/${SDK_VERSION}`,
  };
  if (encodedBody === undefined) {
    return { method, headers, signal };
  }
  headers['Content-Type'] = 'application/x-www-form-urlencoded';
  return { method, headers, body: encodedBody, signal };
}

function runRequestHook(
  hook: ((info: OktopostRequestInfo) => void) | undefined,
  request: string,
  url: string,
  init: FormRequestInit,
): void {
  try {
    hook?.({ method: init.method, url, headers: { ...init.headers }, body: init.body });
  } catch (error) {
    throw new OktopostHookError(
      'onRequest',
      `The onRequest hook failed for ${request}`,
      undefined,
      {
        cause: error,
      },
    );
  }
}

function bodyReadError(origin: ResponseOrigin, cause: unknown): OktopostResponseBodyError {
  return new OktopostResponseBodyError(
    `Failed to read the response body of ${origin.request} (status ${origin.statusCode})`,
    origin.statusCode,
    { cause, requestId: origin.requestId },
  );
}

function unparsableBodyError(origin: ResponseOrigin, text: string): OktopostError {
  const excerpt = text.trim().slice(0, BODY_EXCERPT_LENGTH);
  return new OktopostError(
    `Failed to parse JSON response from ${origin.request} (status ${origin.statusCode})` +
      (excerpt === '' ? '' : `: ${excerpt}`),
    origin.statusCode,
    { requestId: origin.requestId },
  );
}

function runResponseHook(
  hook: ((info: OktopostResponseInfo) => void) | undefined,
  response: Response,
  body: object,
  durationMs: number,
  origin: ResponseOrigin,
): void {
  if (!hook) {
    return;
  }
  const { request, statusCode, requestId } = origin;
  let info: OktopostResponseInfo;
  try {
    info = {
      status: statusCode,
      headers: Object.fromEntries(response.headers.entries()),
      body,
      durationMs,
    };
  } catch (error) {
    throw new OktopostError(
      `Failed to read the response headers of ${request} (status ${statusCode})`,
      statusCode,
      { cause: error, requestId },
    );
  }
  try {
    hook(info);
  } catch (error) {
    throw new OktopostHookError(
      'onResponse',
      `The onResponse hook failed for ${request} (status ${statusCode})`,
      statusCode,
      { cause: error, requestId },
    );
  }
}

function checkEnvelope(response: Response, body: object, origin: ResponseOrigin): void {
  if ((body as { Result?: unknown }).Result === false || !response.ok) {
    throw errorFromResponse({
      statusCode: origin.statusCode,
      body,
      retryAfter: readHeader(response, RETRY_AFTER_HEADER),
      requestId: origin.requestId,
    });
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

function readHeader(response: Response, name: string): string | undefined {
  try {
    return response.headers.get(name) || undefined;
  } catch {
    return undefined;
  }
}

function connectionError(request: string, cause: unknown): OktopostConnectionError {
  const reason = cause instanceof Error ? cause.message : String(cause);
  const code = systemErrorCode(cause);
  return new OktopostConnectionError(
    `Request to ${request} got no response: ${reason}${code === undefined ? '' : ` (${code})`}`,
    { cause },
  );
}
