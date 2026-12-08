import { onAbort } from './abort.js';
import { createAuthHeader } from './auth.js';
import { RateLimiter } from './rate-limiter.js';
import { retryWithBackoff } from './retry.js';
import {
  checkTimeout,
  globalFetch,
  resolveTransportConfig,
  type HttpClientConfig,
  type OktopostRequestInfo,
  type OktopostResponseInfo,
  type TransportConfig,
} from './config.js';
import { describeValue, isDate } from './describe-value.js';
import { LONE_SURROGATE } from './path.js';
import {
  OktopostError,
  OktopostAbortError,
  OktopostConfigError,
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

/**
 * Options for one call, its last argument: every resource method, `me()`, and the methods of
 * `BaseHttpClient` take them (`get`, `post`, `put` and `delete` third, after the query or body).
 * Without them the call follows the client's options; `undefined` or `null` counts as not set.
 */
export interface CallOptions {
  /**
   * Aborts the call: its wait for the client's throttle, the request in flight (the response body
   * read included) and the waits before it is sent again. The call then rejects with
   * `OktopostAbortError` and is not sent again; a signal that has already aborted rejects before
   * anything is sent. An abort after the request was sent does not undo it: the API may still run
   * it, so a POST, PUT or DELETE may have saved its write. A `listAll()` sends every page with these
   * options, so it stops at the next page. For a deadline on the whole call, retries and waits
   * included, pass `AbortSignal.timeout(ms)`.
   */
  signal?: AbortSignal | undefined;
  /**
   * Milliseconds each attempt of this call may take, reading the response body included, in place
   * of the client's `timeout` and by the same rule: a number from 1 to 2147483647. An invalid one
   * throws `OktopostConfigError` before anything is sent.
   */
  timeout?: number | undefined;
}

export interface RequestOptions extends CallOptions {
  /** Parameters encoded into the URL's query string. */
  query?: object | undefined;
  /** Parameters sent form-encoded (`application/x-www-form-urlencoded`). Not allowed with GET. */
  body?: object | undefined;
}

/** @internal */
export type RequestContent = Pick<RequestOptions, 'query' | 'body'>;

interface Attempt {
  request: string;
  number: number;
  timeout: number;
  timeoutOrCallerAbort: AbortSignal;
  callerSignal?: AbortSignal;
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

  /**
   * Sends a GET with `query` on the URL. The call's `options` come third, after `query`: passed
   * second, `{ timeout }` would be sent as a query parameter.
   */
  async get<T>(path: string, query?: object, options?: CallOptions): Promise<T> {
    return (await this.send<T>('GET', path, { query }, options)).body;
  }

  /**
   * Sends a POST with `body` form-encoded. The call's `options` come third, after `body`: passed
   * second, `{ timeout }` would be sent as a form field.
   */
  async post<T>(path: string, body?: object, options?: CallOptions): Promise<T> {
    return (await this.send<T>('POST', path, { body }, options)).body;
  }

  /**
   * Sends a PUT with `query` on the URL and no body. The API reads parameters only from the query
   * string and a POST form body (PHP fills `$_POST` for a POST only), so it never sees a PUT body.
   * Most updates are a POST to `/resource/:id`, which the API routes to the same update action.
   * `/calendar/custom-events` is the one endpoint that parses a PUT body: use
   * `request('PUT', path, { body })` for it. The call's `options` come third, after `query`.
   */
  async put<T>(path: string, query?: object, options?: CallOptions): Promise<T> {
    return (await this.send<T>('PUT', path, { query }, options)).body;
  }

  /**
   * Sends a DELETE with `query` on the URL and no body. The API reads parameters only from the
   * query string and a POST form body, so it never sees a DELETE body. The call's `options` come
   * third, after `query`.
   */
  async delete<T>(path: string, query?: object, options?: CallOptions): Promise<T> {
    return (await this.send<T>('DELETE', path, { query }, options)).body;
  }

  /**
   * Sends `options.query` on the URL and `options.body` form-encoded. The API reads parameters
   * only from the query string and a POST form body; `/calendar/custom-events` is the one
   * endpoint that also parses a PUT body, which is what `request('PUT', path, { body })` is for.
   * `path` starts with `/`, as in `/post`. A GET with a body, or a path without the leading `/`, is
   * rejected with an `OktopostError` before anything is sent. `signal` and `timeout` apply as in
   * `CallOptions`.
   */
  async request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
    const { query, body } = options ?? {};
    return (await this.send<T>(method, path, { query, body }, options)).body;
  }

  /** @internal */
  async send<B>(
    method: HttpMethod,
    path: string,
    content: RequestContent = {},
    options?: CallOptions,
  ): Promise<ApiResponse<B>> {
    const { query, body } = content;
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
    const request = `${method} ${path}`;
    const { signal, timeout } = resolveCallOptions(options, this.config.timeout, request);
    const fetch = this.fetchFn ?? globalFetch();
    const url = this.buildUrl(path, query, request);
    const encodedBody = body ? encodeForm(body, request) : undefined;
    const { maxRetries, retryBaseDelayMs, maxRateLimitWaitMs, retryWritesOnServerError } =
      this.config;
    const throwIfAborted = () => {
      if (signal?.aborted) {
        throw abortError(request, signal);
      }
    };

    return retryWithBackoff(
      async (attemptNumber) => {
        await this.rateLimiter.acquire(signal);
        throwIfAborted();

        const controller = new AbortController();
        const init = requestInit(method, this.authHeader, encodedBody, controller.signal);
        runRequestHook(this.config.onRequest, request, url, init, attemptNumber);
        throwIfAborted();

        const attempt: Attempt = {
          request,
          number: attemptNumber,
          timeout,
          timeoutOrCallerAbort: controller.signal,
          callerSignal: signal,
        };
        const stopForwarding = onAbort(signal, () => controller.abort(signal?.reason));
        const startTime = Date.now();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        try {
          let response: Response;
          try {
            response = await settleBeforeAbort(fetch(url, init), controller.signal);
          } catch (error) {
            throw attemptError(attempt, error);
          }
          return await this.handleResponse<B>(response, attempt, Date.now() - startTime);
        } finally {
          clearTimeout(timeoutId);
          stopForwarding();
        }
      },
      {
        maxRetries,
        baseDelayMs: retryBaseDelayMs,
        maxRateLimitWaitMs,
        idempotent: method === 'GET',
        retryWritesOnServerError,
        signal,
      },
    );
  }

  private async handleResponse<B>(
    response: Response,
    attempt: Attempt,
    durationMs: number,
  ): Promise<ApiResponse<B>> {
    const origin: ResponseOrigin = {
      request: attempt.request,
      statusCode: response.status,
      requestId: readHeader(response, REQUEST_ID_HEADER),
    };
    const text = await readBody(response, attempt, origin);
    const body = text === undefined ? undefined : parseJson(text);
    if (text !== undefined) {
      runResponseHook(this.config.onResponse, response, body ?? text, durationMs, origin, attempt);
    }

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
      throw unparsableBodyError(origin, text ?? '');
    }
    checkEnvelope(response, body, origin);
    return { ...origin, body: body as B };
  }

  private buildUrl(path: string, query: object | undefined, request: string): string {
    const url = new URL(`${this.config.baseUrl}${path}`);
    if (query) {
      appendParams(url.searchParams, query, request);
    }
    return url.toString();
  }
}

function resolveCallOptions(
  options: CallOptions | undefined,
  clientTimeout: number,
  request: string,
): { signal?: AbortSignal; timeout: number } {
  if (options != null && typeof options !== 'object') {
    throw new OktopostConfigError(
      `options of ${request} must be an object, got ${describeValue(options)}`,
    );
  }
  const { signal, timeout } = options ?? {};
  if (timeout != null) {
    checkTimeout(`timeout of ${request}`, timeout);
  }
  if (signal != null && !isAbortSignal(signal)) {
    throw new OktopostConfigError(
      `signal of ${request} must be an AbortSignal, got ${describeValue(signal)}`,
    );
  }
  return { signal: signal ?? undefined, timeout: timeout ?? clientTimeout };
}

function isAbortSignal(value: unknown): value is AbortSignal {
  const candidate = value as Partial<AbortSignal> | null;
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    typeof candidate.aborted === 'boolean' &&
    typeof candidate.addEventListener === 'function' &&
    typeof candidate.removeEventListener === 'function'
  );
}

async function readBody(
  response: Response,
  attempt: Attempt,
  origin: ResponseOrigin,
): Promise<string | undefined> {
  try {
    return await settleBeforeAbort(response.text(), attempt.timeoutOrCallerAbort);
  } catch (error) {
    if (attempt.callerSignal?.aborted || !hasOwnErrorClass(origin.statusCode)) {
      throw attemptError(attempt, error, origin);
    }
    return undefined;
  }
}

function attemptError(attempt: Attempt, cause: unknown, origin?: ResponseOrigin): OktopostError {
  if (attempt.callerSignal?.aborted) {
    return abortError(attempt.request, attempt.callerSignal, origin);
  }
  if (attempt.timeoutOrCallerAbort.aborted) {
    return new OktopostTimeoutError(
      `Request to ${attempt.request} timed out after ${attempt.timeout}ms`,
      origin?.statusCode,
      { cause, requestId: origin?.requestId },
    );
  }
  return origin ? bodyReadError(origin, cause) : connectionError(attempt.request, cause);
}

function abortError(
  request: string,
  signal: AbortSignal,
  origin?: ResponseOrigin,
): OktopostAbortError {
  return new OktopostAbortError(`Request to ${request} was aborted`, origin?.statusCode, {
    cause: signal.reason,
    requestId: origin?.requestId,
  });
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
        const sentKey = sendableKey(childKey, path, request);
        append(`${key}[${sentKey}]`, childValue, `${path}.${childKey}`);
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
    append(sendableKey(key, 'params', request), value, `params.${key}`);
  }
}

function sendableKey(key: string, path: string, request: string): string {
  if (LONE_SURROGATE.test(key)) {
    throw unsendableError(`a key of ${path}`, request, key);
  }
  return key;
}

function isPlainObject(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return (
    prototype === null ||
    prototype === Object.prototype ||
    Object.getPrototypeOf(prototype as object) === null
  );
}

/** A lone surrogate is not sendable: `URLSearchParams` would send U+FFFD in its place. */
function isSendableScalar(value: unknown): boolean {
  return (
    (typeof value === 'string' && !LONE_SURROGATE.test(value)) ||
    typeof value === 'boolean' ||
    typeof value === 'bigint' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function unsendableError(path: string, request: string, value: unknown): OktopostError {
  if (typeof value === 'string') {
    return new OktopostError(
      `Cannot send ${path} of ${request}, which is ${describeValue(value)}, a string with a lone ` +
        'surrogate: pass well-formed Unicode',
    );
  }
  const remedy = isDate(value)
    ? "pass the date string or Unix time the parameter's type names"
    : typeof value === 'number'
      ? 'pass a finite number'
      : 'pass a string, a finite number, a bigint, a boolean, or an array or plain object of those';
  return new OktopostError(
    `Cannot send ${path} of ${request}, which is ${describeValue(value)}: ${remedy}`,
  );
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
  attempt: number,
): void {
  try {
    hook?.({ method: init.method, url, headers: { ...init.headers }, body: init.body, attempt });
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
  body: unknown,
  durationMs: number,
  origin: ResponseOrigin,
  attempt: Attempt,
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
      attempt: attempt.number,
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
