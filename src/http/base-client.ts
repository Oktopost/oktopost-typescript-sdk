import { createAuthHeader } from './auth.js';
import { RateLimiter } from './rate-limiter.js';
import { retryWithBackoff } from './retry.js';
import {
  OktopostError,
  OktopostApiError,
  OktopostAuthError,
  OktopostRateLimitError,
  OktopostTimeoutError,
  OktopostNotFoundError,
  OktopostPermissionError,
  OktopostResponseBodyError,
  OktopostHookError,
  BODY_EXCERPT_LENGTH,
  type OktopostApiErrors,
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
  /** The implementation must honor the supplied AbortSignal through the response body read. */
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}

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
            throw error;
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
        maxRateLimitWaitMs: this.config.maxRateLimitWaitMs,
        idempotent: method === 'GET',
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
    if (response.status === 401) {
      await discardBody(response);
      throw new OktopostAuthError();
    }

    if (response.status === 403) {
      await discardBody(response);
      throw new OktopostPermissionError();
    }

    if (response.status === 404) {
      await discardBody(response);
      throw new OktopostNotFoundError();
    }

    let text: string;
    try {
      text = await response.text();
    } catch (error) {
      if (response.status !== 429) {
        throw signal.aborted
          ? this.timeoutError(method, path, response.status, error)
          : new OktopostResponseBodyError(
              `Failed to read the response body of ${method} ${path} (status ${response.status})`,
              response.status,
              { cause: error },
            );
      }
      text = '';
    }

    const data = parseJson(text) as
      | (T & { Result?: boolean; Errors?: OktopostApiErrors })
      | undefined;

    if (response.status === 429) {
      throw OktopostRateLimitError.fromResponse(
        response.status,
        data,
        response.headers.get('retry-after'),
        text,
      );
    }

    if (data === undefined) {
      const excerpt = text.trim().slice(0, BODY_EXCERPT_LENGTH);
      throw new OktopostError(
        `Failed to parse JSON response from ${method} ${path} (status ${response.status})` +
          (excerpt === '' ? '' : `: ${excerpt}`),
        response.status,
      );
    }

    const { onResponse } = this.config;
    if (onResponse) {
      let info: OktopostResponseInfo;
      try {
        info = {
          status: response.status,
          headers: Object.fromEntries(response.headers.entries()),
          body: data,
          durationMs,
        };
      } catch (error) {
        throw new OktopostError(
          `Failed to read the response headers of ${method} ${path} (status ${response.status})`,
          response.status,
          { cause: error },
        );
      }
      try {
        onResponse(info);
      } catch (error) {
        throw new OktopostHookError(
          'onResponse',
          `The onResponse hook failed for ${method} ${path} (status ${response.status})`,
          response.status,
          { cause: error },
        );
      }
    }

    if (data.Result === false) {
      throw OktopostApiError.fromResponse(response.status, data);
    }

    if (!response.ok) {
      throw new OktopostApiError(
        `Request failed with status ${response.status}`,
        response.status,
        data.Errors,
      );
    }

    rememberOrigin(data, method, path, response.status);
    return data;
  }

  private timeoutError(
    method: string,
    path: string,
    statusCode: number | undefined,
    cause: unknown,
  ): OktopostTimeoutError {
    return new OktopostTimeoutError(
      `Request to ${method} ${path} timed out after ${this.config.timeout}ms`,
      statusCode,
      { cause },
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

function parseJson(text: string): { Errors?: OktopostApiErrors } | undefined {
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as { Errors?: OktopostApiErrors })
      : undefined;
  } catch {
    return undefined;
  }
}

// undici holds the connection until an unread body is consumed or garbage-collected.
async function discardBody(response: Response): Promise<void> {
  await Promise.resolve()
    .then(() => response.body?.cancel?.())
    .catch(() => undefined);
}
