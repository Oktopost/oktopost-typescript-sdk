import { onAbort } from './abort.js';
import { createAuthHeader } from './auth.js';
import { accountKey, rateLimiterFor } from './rate-limiter.js';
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
  OktopostArgumentError,
  OktopostAbortError,
  OktopostConfigError,
  OktopostTimeoutError,
  OktopostResponseBodyError,
  OktopostHookError,
  OktopostConnectionError,
  errorFromResponse,
  isErrorWithoutBody,
  systemErrorCode,
  unparsableBodyMessage,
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

/**
 * Sends requests to the API with the client's credentials and options: what `client.getHttpClient()`
 * returns, for endpoints the SDK does not cover. Its requests share the client's throttle, retries
 * and hooks, and resolve to the parsed JSON body.
 */
export class BaseHttpClient {
  readonly #config: Omit<TransportConfig, 'fetch'>;
  readonly #authHeader: string;
  readonly #rateLimiterKey: string | symbol;
  readonly #fetch: typeof globalThis.fetch | undefined;

  /** @internal */
  constructor(config: HttpClientConfig) {
    const { fetch, ...settings } = resolveTransportConfig(config);
    this.#config = settings;
    this.#authHeader = createAuthHeader(config.accountId, config.apiKey);
    this.#rateLimiterKey = settings.shareThrottle
      ? accountKey(settings.baseUrl, config.accountId)
      : Symbol();
    this.#fetch = fetch;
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
   * string and a POST form body, so it never sees a PUT body. Most updates are a POST to
   * `/resource/:id`, which the API treats as the same update. `/calendar/custom-events` is the one
   * endpoint that reads a PUT body: use `request('PUT', path, { body })` for it. The call's
   * `options` come third, after `query`.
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
   * endpoint that also reads a PUT body, which is what `request('PUT', path, { body })` is for.
   * `path` starts with `/`, as in `/post`. A GET with a body, or a path without the leading `/`, is
   * rejected with an `OktopostArgumentError` before anything is sent. `signal` and `timeout` apply
   * as in `CallOptions`.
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
    if (typeof path !== 'string') {
      throw new OktopostArgumentError(`Cannot send ${method}: pass the request path as a string`);
    }
    if (!path.startsWith('/')) {
      throw new OktopostArgumentError(
        `Cannot send ${method} ${path}: the path must start with /, since it is appended to baseUrl`,
      );
    }
    if (body && method === 'GET') {
      throw new OktopostArgumentError(
        `A GET cannot carry a body: send the parameters of GET ${path} as query`,
      );
    }
    const request = `${method} ${path}`;
    const { signal, timeout } = resolveCallOptions(options, this.#config.timeout, request);
    const fetch = this.#fetch ?? globalFetch();
    const url = this.#buildUrl(path, query, request);
    const encodedBody = body == null ? undefined : encodeForm(body, request);
    const { maxRetries, retryBaseDelayMs, maxRateLimitWaitMs, retryWritesOnServerError } =
      this.#config;
    const throwIfAborted = () => {
      if (signal?.aborted) {
        throw abortError(request, signal);
      }
    };

    return retryWithBackoff(
      async (attemptNumber) => {
        await rateLimiterFor(this.#rateLimiterKey).acquire(signal);
        throwIfAborted();

        const controller = new AbortController();
        const headers = requestHeaders(encodedBody);
        runRequestHook(this.#config.onRequest, request, {
          method,
          url,
          headers: { ...headers },
          body: encodedBody,
          attempt: attemptNumber,
        });
        throwIfAborted();
        const init: FormRequestInit = {
          method,
          headers: { ...headers, Authorization: this.#authHeader },
          ...(encodedBody === undefined ? {} : { body: encodedBody }),
          signal: controller.signal,
          redirect: 'manual',
        };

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
          let response: unknown;
          try {
            response = await settleBeforeAbort(fetch(url, init), controller.signal);
          } catch (error) {
            throw attemptError(attempt, error);
          }
          if (controller.signal.aborted) {
            // Headers that arrived after cancellation must not change retry eligibility.
            if (isResponse(response)) discardBody(response).catch(() => undefined);
            throw attemptError(attempt, controller.signal.reason);
          }
          if (!isResponse(response)) {
            throw notAResponseError(request, describeValue(response));
          }
          if (response.redirected === true) {
            discardBody(response).catch(() => undefined);
            controller.abort();
            throw new OktopostConfigError(
              `The fetch that sent ${request} followed a redirect: it must pass ` +
                "redirect: 'manual' on. Check baseUrl as well",
            );
          }
          return await this.#handleResponse<B>(response, attempt, Date.now() - startTime);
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

  async #handleResponse<B>(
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
    const error = responseError(origin, body, text, readHeader(response, RETRY_AFTER_HEADER));
    if (text !== undefined) {
      runResponseHook(this.#config.onResponse, response, text, durationMs, origin, attempt);
    }
    if (error !== undefined) {
      throw error;
    }
    return { ...origin, body: body as B };
  }

  #buildUrl(path: string, query: object | undefined, request: string): string {
    const url = new URL(`${this.#config.baseUrl}${path}`);
    if (query != null) {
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

function isResponse(value: unknown): value is Response {
  const candidate = value as Partial<Response> | null | undefined;
  return typeof candidate?.status === 'number' && typeof candidate.text === 'function';
}

function notAResponseError(request: string, got: string): OktopostConfigError {
  return new OktopostConfigError(
    `The fetch that sent ${request} must resolve to a Response, with a numeric status and a ` +
      `text() method, got ${got}`,
  );
}

// undici holds the connection until an unread body is consumed or garbage-collected.
async function discardBody(response: Response): Promise<void> {
  await response.body?.cancel();
}

async function readBody(
  response: Response,
  attempt: Attempt,
  origin: ResponseOrigin,
): Promise<string | undefined> {
  let text: unknown;
  try {
    text = await settleBeforeAbort(response.text(), attempt.timeoutOrCallerAbort);
    // A custom fetch can fulfill on abort, before the fallback timer rejects.
    attempt.timeoutOrCallerAbort.throwIfAborted();
  } catch (error) {
    if (attempt.callerSignal?.aborted || !isErrorWithoutBody(origin.statusCode)) {
      throw attemptError(attempt, error, origin);
    }
    return undefined;
  }
  if (typeof text !== 'string') {
    throw notAResponseError(attempt.request, `one whose text() resolves to ${describeValue(text)}`);
  }
  return text;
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

/**
 * `value` as JSON text, for a parameter the API reads as JSON. Throws an
 * `OktopostArgumentError` naming the parameter, by the rule of the form encoder, for a string or
 * key with a lone surrogate (`JSON.stringify` writes it as `\udXXX`, which the API cannot read, so
 * it takes the whole parameter as `null`), a number that is not finite (written as `null`), a
 * function or symbol (left out), and an object other than an array, a plain object or one with
 * `toJSON` (a `Map` or `Set` is written as `{}`); and for a value `JSON.stringify` cannot write.
 */
export function encodeJson(value: unknown, path: string, request: string): string {
  const paths = new Map<object, string>();
  const checked = function (this: Record<string, unknown>, key: string, child: unknown): unknown {
    const holderPath = paths.get(this);
    let childPath = path;
    if (holderPath !== undefined) {
      childPath = Array.isArray(this)
        ? `${holderPath}[${key}]`
        : `${holderPath}.${sendableKey(key, holderPath, request)}`;
    }
    // JSON.stringify calls toJSON before this replacer. Validate what will go on the wire.
    if (child === undefined || child === null) {
      const original: unknown = Object.getOwnPropertyDescriptor(this, key)?.value;
      if (
        child === undefined &&
        (holderPath === undefined || original !== undefined || Array.isArray(this))
      ) {
        throw unsendableError(childPath, request, child);
      }
      if (child === null && original != null && isDate(original)) {
        throw unsendableError(childPath, request, original);
      }
    }
    if (!isJsonSendable(child)) {
      throw unsendableError(childPath, request, child);
    }
    if (typeof child === 'string' && LONE_SURROGATE.test(child)) {
      throw unsendableError(childPath, request, child);
    }
    if (typeof child === 'object' && child !== null) {
      paths.set(child, childPath);
    }
    return child;
  };
  try {
    return JSON.stringify(value, checked);
  } catch (error) {
    if (error instanceof OktopostArgumentError) {
      throw error;
    }
    throw new OktopostArgumentError(
      `Cannot send ${path} of ${request} as JSON: pass a JSON-serializable value`,
      {
        cause: error,
      },
    );
  }
}

function encodeForm(body: object, request: string): string {
  const form = new URLSearchParams();
  appendParams(form, body, request);
  return form.toString();
}

/**
 * Appends `params` in the API's bracket notation (`ids[]=a`, `users[0][email]=b`), skipping `null`
 * and `undefined`. Sends `true` as `1` and `false` as `0`, the form that every endpoint reads.
 * Throws an `OktopostArgumentError` naming the parameter for a value it cannot send.
 */
function appendParams(target: URLSearchParams, params: object, request: string): void {
  checkPlainObject(params, 'params', request);
  const holders = new Set<object>([params]);
  const append = (key: string, value: unknown, path: string): void => {
    if (value === undefined || value === null) {
      return;
    }
    if (typeof value === 'object') {
      if (holders.has(value)) {
        throw new OktopostArgumentError(
          `Cannot send ${path} of ${request}, which contains itself: pass an object without ` +
            'circular references',
        );
      }
      holders.add(value);
      appendChildren(key, value, path);
      holders.delete(value);
      return;
    }
    if (!isSendableScalar(value)) {
      throw unsendableError(path, request, value);
    }
    target.append(key, String(typeof value === 'boolean' ? Number(value) : value));
  };
  const appendChildren = (key: string, value: object, path: string): void => {
    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) {
        const itemKey = item !== null && typeof item === 'object' ? `${key}[${index}]` : `${key}[]`;
        append(itemKey, item, `${path}[${index}]`);
      }
      return;
    }
    if (!isPlainObject(value)) {
      throw unsendableError(path, request, value);
    }
    for (const [childKey, childValue] of Object.entries(value)) {
      const sentKey = sendableKey(childKey, path, request);
      append(`${key}[${sentKey}]`, childValue, `${path}.${childKey}`);
    }
  };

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

export function isPlainObject(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || Object.getPrototypeOf(prototype as object) === null;
}

/**
 * The message does not quote a string, which can be the JSON text of settings holding credentials.
 */
export function checkPlainObject(
  value: object | null | undefined,
  path: string,
  request: string,
): void {
  if (value == null || !isPlainObject(value)) {
    const shown = typeof value === 'string' ? 'a string' : describeValue(value);
    throw new OktopostArgumentError(
      `Cannot send ${path} of ${request}, which is ${shown}: pass a plain object`,
    );
  }
}

function isJsonSendable(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (typeof value === 'function' || typeof value === 'symbol') {
    return false;
  }
  if (typeof value !== 'object' || value === null) {
    return true;
  }
  return Array.isArray(value) || isPlainObject(value);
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

function unsendableError(path: string, request: string, value: unknown): OktopostArgumentError {
  if (typeof value === 'string') {
    return new OktopostArgumentError(
      `Cannot send ${path} of ${request}, which is a string with a lone ` +
        'surrogate: pass well-formed Unicode',
    );
  }
  const remedy = isDate(value)
    ? "pass the date string or Unix time the parameter's type names"
    : typeof value === 'number'
      ? 'pass a finite number'
      : 'pass a string, a finite number, a bigint, a boolean, or an array or plain object of those';
  return new OktopostArgumentError(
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
  redirect: 'manual';
}

/** Every header of a request but `Authorization`, which only `fetch` gets. */
function requestHeaders(encodedBody: string | undefined): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': `oktopost-node/${SDK_VERSION}`,
  };
  if (encodedBody !== undefined) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
  }
  return headers;
}

function runRequestHook(
  hook: ((info: OktopostRequestInfo) => void) | undefined,
  request: string,
  info: OktopostRequestInfo,
): void {
  try {
    hook?.(info);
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

/** Gives the hook a body parsed again from `text`, so what it changes is its own copy. */
function runResponseHook(
  hook: ((info: OktopostResponseInfo) => void) | undefined,
  response: Response,
  text: string,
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
      headers: Object.fromEntries(response.headers?.entries() ?? []),
      body: parseJson(text) ?? text,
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

/** The error a response fails its call with, decided before `onResponse` sees the response. */
function responseError(
  origin: ResponseOrigin,
  body: object | undefined,
  text: string | undefined,
  retryAfter: string | undefined,
): OktopostError | undefined {
  const { request, statusCode, requestId } = origin;
  const succeeded = statusCode >= 200 && statusCode < 300;
  if (!succeeded || (body as { Result?: unknown } | undefined)?.Result === false) {
    return errorFromResponse({ ...origin, body, text, retryAfter });
  }
  if (body === undefined) {
    const message = unparsableBodyMessage(request, statusCode, text ?? '');
    return new OktopostError(message, statusCode, { requestId });
  }
  return undefined;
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
