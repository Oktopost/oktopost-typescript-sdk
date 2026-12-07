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
   * A GET with a body is rejected with an `OktopostError` before anything is sent.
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
    if (body && method === 'GET') {
      throw new OktopostError(
        `A GET cannot carry a body: send the parameters of GET ${path} as query`,
      );
    }
    const fetch = this.fetchFn ?? globalFetch();
    const url = this.buildUrl(path, query);
    const request = `${method} ${path}`;
    const { timeout, maxRetries, retryBaseDelayMs, maxRateLimitWaitMs, retryWritesOnServerError } =
      this.config;

    return retryWithBackoff(
      async () => {
        await this.rateLimiter.acquire();

        const controller = new AbortController();
        const encodedBody = body ? this.encodeFormBody(body) : undefined;
        const init = requestInit(method, this.authHeader, encodedBody, controller.signal);
        runRequestHook(this.config.onRequest, request, url, init);

        const startTime = Date.now();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        try {
          let response: Response;
          try {
            response = await fetch(url, init);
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
      requestId: readRequestId(response),
    };
    let text = '';
    try {
      text = await response.text();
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
        retryAfter: origin.statusCode === 429 ? response.headers.get('retry-after') : undefined,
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
      for (const [childKey, childValue] of Object.entries(value)) {
        this.appendEncoded(params, `${key}[${childKey}]`, childValue);
      }
      return;
    }

    params.append(key, String(value));
  }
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

function readRequestId(response: Response): string | undefined {
  try {
    return response.headers.get(REQUEST_ID_HEADER) || undefined;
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
