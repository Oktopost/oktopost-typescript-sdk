import type { OktopostApiCodes, OktopostApiErrors } from '../types/common.js';

export type { OktopostApiCodes, OktopostApiErrors };

/** Which limit refused the call; see `OktopostRateLimitError.limit`. */
export type OktopostRateLimitKind = 'plan' | 'burst';

const BODY_EXCERPT_LENGTH = 200;

export interface OktopostErrorOptions {
  cause?: unknown;
  /** The `X-Trace-ID` header of the response. */
  requestId?: string | undefined;
}

/** The base class of every error the SDK throws. */
export class OktopostError extends Error {
  /** The HTTP status of the response; undefined when no response arrived. */
  readonly statusCode?: number;
  /**
   * The id the API gave the request (its `X-Trace-ID` response header), which Oktopost support
   * can look up. Undefined when no response arrived or the response carried no id.
   */
  readonly requestId?: string;

  constructor(message: string, statusCode?: number, options?: OktopostErrorOptions) {
    super(message, options);
    this.name = 'OktopostError';
    this.statusCode = statusCode;
    this.requestId = options?.requestId;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasEntries(value: unknown): value is object {
  return typeof value === 'object' && value !== null && Object.keys(value).length > 0;
}

function messagesIn(value: unknown): string[] {
  if (typeof value === 'string') {
    return value === '' ? [] : [value];
  }
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  return Object.values(value).flatMap(messagesIn);
}

interface ErrorBody {
  messages: string[];
  errors?: OktopostApiErrors;
  codes?: OktopostApiCodes;
}

function readErrorBody(body: unknown): ErrorBody {
  if (!isRecord(body)) {
    return { messages: [] };
  }
  const { Errors, Codes, Error: error } = body;
  return {
    messages: [...messagesIn(Errors), ...messagesIn(error)],
    errors: hasEntries(Errors) ? (Errors as OktopostApiErrors) : undefined,
    codes: isRecord(Codes) && hasEntries(Codes) ? (Codes as OktopostApiCodes) : undefined,
  };
}

function isPlanLimit(errors: OktopostApiErrors | undefined): boolean {
  const apiErrors: unknown = isRecord(errors) ? errors.API : undefined;
  return isRecord(apiErrors) && typeof apiErrors.RateLimit === 'string';
}

function parseRetryAfter(value: string | null | undefined): number | undefined {
  const trimmed = value?.trim();
  if (trimmed === undefined || !/^\d+$/.test(trimmed)) {
    return undefined;
  }
  const seconds = Number(trimmed);
  return Number.isSafeInteger(seconds) ? seconds : undefined;
}

function bodyExcerpt(text: string | undefined): string {
  return text?.trim().slice(0, BODY_EXCERPT_LENGTH) ?? '';
}

export function unparsableBodyMessage(request: string, statusCode: number, text: string): string {
  const excerpt = bodyExcerpt(text);
  return (
    `Failed to parse JSON response from ${request} (status ${statusCode})` +
    (excerpt === '' ? '' : `: ${excerpt}`)
  );
}

function isRedirect(statusCode: number): boolean {
  return statusCode >= 300 && statusCode < 400;
}

export interface ResponseErrorInit {
  /** `METHOD path`, such as `GET /user/00A000000000001`. */
  request: string;
  statusCode: number;
  /** The parsed JSON body; undefined when the body was not JSON. */
  body: unknown;
  /** The body as text; undefined when it could not be read. */
  text?: string;
  /** The `Retry-After` header; read only when the answer is a rate limit. */
  retryAfter?: string | null;
  requestId?: string;
}

/**
 * Whether the status alone says what went wrong (a redirect, 401, 403, 404, 429), so the error can
 * be built without a readable body. A body carrying `Errors.API.RateLimit` still makes a 401, 403
 * or 404 a rate limit (`errorFromResponse`).
 */
export function isErrorWithoutBody(statusCode: number): boolean {
  return isRedirect(statusCode) || [401, 403, 404, 429].includes(statusCode);
}

/**
 * Builds the error for a response with a status outside 2xx or `Result: false`: a rate limit for a
 * 429 or another answer below 500, other than a redirect, whose body carries
 * `Errors.API.RateLimit`, otherwise the class of the status; the message, `errors` and `codes` come
 * from the body. A redirect is never a rate limit, and neither is a 5xx, whatever the body says:
 * the request may have run before either was sent, and a rate limit is sent again whatever its
 * method.
 */
export function errorFromResponse(init: ResponseErrorInit): OktopostApiError {
  const { request, statusCode, body, requestId } = init;
  const errorBody = readErrorBody(body);
  if (isRedirect(statusCode)) {
    return new OktopostApiError(
      `${request} was answered with a redirect (status ${statusCode}), which the client does not ` +
        'follow: check baseUrl',
      statusCode,
      { ...errorBody, requestId },
    );
  }
  if (statusCode === 429 || (statusCode < 500 && isPlanLimit(errorBody.errors))) {
    return rateLimitError(init, errorBody);
  }
  const options = { ...errorBody, requestId };
  const message = options.messages[0];
  switch (statusCode) {
    case 401:
      return new OktopostAuthError(message, options);
    case 403:
      return new OktopostPermissionError(message, options);
    case 404:
      return new OktopostNotFoundError(message, options);
    default:
      return new OktopostApiError(message ?? defaultMessage(init), statusCode, options);
  }
}

function defaultMessage({ request, statusCode, body, text }: ResponseErrorInit): string {
  if (body === undefined) {
    return unparsableBodyMessage(request, statusCode, text ?? '');
  }
  return isRecord(body) && body.Result === false
    ? 'Unknown API error'
    : `Request failed with status ${statusCode}`;
}

function rateLimitError(init: ResponseErrorInit, body: ErrorBody): OktopostRateLimitError {
  const excerpt = init.body === undefined ? bodyExcerpt(init.text) : '';
  return new OktopostRateLimitError(body.messages[0] || excerpt || 'Too Many Requests', {
    ...body,
    statusCode: init.statusCode,
    limit: isPlanLimit(body.errors) ? 'plan' : 'burst',
    retryAfter: parseRetryAfter(init.retryAfter),
    requestId: init.requestId,
  });
}

export interface OktopostApiErrorOptions extends OktopostErrorOptions {
  /** The response's `Errors`, as the API sent it. */
  errors?: OktopostApiErrors | undefined;
  /** The response's `Codes`. */
  codes?: OktopostApiCodes | undefined;
  /** Every message the response carried. Defaults to the messages in `errors`. */
  messages?: string[] | undefined;
}

/**
 * The call was answered with an error: a status outside 2xx, or `Result: false`. A proxy or load
 * balancer in front of the API can send one too, with a body of its own such as an HTML page.
 * `message` is the first message the API sent, `messages[0]`. When the body carried none,
 * `messages` is empty and `message` is a default text, which can include up to 200 characters of a
 * body that is not JSON. The client follows no redirect, so a 3xx is this error as well, and its
 * `message` says so.
 *
 * A 4xx or 5xx whose body cannot be read is an `OktopostResponseBodyError` or an
 * `OktopostTimeoutError` with that `statusCode` instead, except for a 401, 403, 404 or 429, which
 * keeps its own class.
 */
export class OktopostApiError extends OktopostError {
  /** The response's `Errors` as the API sent it; undefined when it sent none or an empty list. */
  readonly errors?: OktopostApiErrors;
  /**
   * The response's `Codes`: the numeric code of each message in `errors`, keyed the same way, such
   * as `{ Post: { License: 30004 } }`. Undefined when the API sent none.
   */
  readonly codes?: OktopostApiCodes;
  /**
   * Every message the response carried, in the order the API sent them: those in `errors`, then
   * the top-level `Error` of the upload endpoint. Empty when the body carried none, such as the
   * page of a proxy or load balancer.
   */
  readonly messages: string[];

  constructor(message: string, statusCode: number, options: OktopostApiErrorOptions = {}) {
    super(message, statusCode, options);
    this.name = 'OktopostApiError';
    this.errors = options.errors;
    this.codes = options.codes;
    this.messages = options.messages ?? messagesIn(options.errors);
  }
}

/** 401: the API refused the credentials, or the user's access to what the call names. */
export class OktopostAuthError extends OktopostApiError {
  constructor(
    message: string = 'Unauthorized: the API refused the credentials or access to this resource',
    options: OktopostApiErrorOptions = {},
  ) {
    super(message, 401, options);
    this.name = 'OktopostAuthError';
  }
}

/** 403: the user, or the account's license, does not allow the call. */
export class OktopostPermissionError extends OktopostApiError {
  constructor(
    message: string = 'Insufficient permissions for this resource',
    options: OktopostApiErrorOptions = {},
  ) {
    super(message, 403, options);
    this.name = 'OktopostPermissionError';
  }
}

/**
 * 404: no such route, or, from some methods, no such entity. Most methods answer 400 to an id the
 * API does not know, an `OktopostApiError`.
 */
export class OktopostNotFoundError extends OktopostApiError {
  constructor(
    message: string = 'The requested resource was not found',
    options: OktopostApiErrorOptions = {},
  ) {
    super(message, 404, options);
    this.name = 'OktopostNotFoundError';
  }
}

export interface OktopostRateLimitErrorOptions extends OktopostApiErrorOptions {
  /** Defaults to 429. */
  statusCode?: number | undefined;
  /** Defaults to `burst`. */
  limit?: OktopostRateLimitKind | undefined;
  /** Seconds. */
  retryAfter?: number | undefined;
}

/**
 * The API refused the call for a rate limit: a 429, or another answer below 500 whose body carries
 * `Errors.API.RateLimit` (the plan limit, a 400). `statusCode` is the status the answer had. A 5xx
 * or a redirect is an `OktopostApiError` whatever its body says. The API checks its limits before it
 * runs the call, so a refused write saved nothing.
 *
 * The client sends a refused call again, whatever its method, only when the answer carries a
 * `Retry-After` that fits `maxRateLimitWaitMs`. The API sends none with either limit, so the call
 * rejects at once, and the caller decides when to call again: see `limit`.
 */
export class OktopostRateLimitError extends OktopostApiError {
  /**
   * - `plan`: a 400. The API user is over their calls per second, which are free again a second
   *   later, or over their quota for the period, which starts anew when the period ends: for a day,
   *   at midnight UTC. The API answers the same for both: when it still refuses calls a few
   *   seconds later, the quota is used up.
   * - `burst`: a 429, for too many calls within 5 seconds. More than 120 from one API user, or from
   *   one IP address, block that user or address for 15 minutes. More than 240 from all the users of
   *   an account are refused without a block, until the account's calls of the last 5 seconds are
   *   fewer. The API answers the same for both: when it still refuses calls a few seconds after the
   *   account's other calls have stopped, it is the block. Calls made meanwhile do not prolong it.
   */
  readonly limit: OktopostRateLimitKind;
  /**
   * Seconds to wait before calling again, from the `Retry-After` header of the answer; undefined
   * when it has none, as the answers of the API do.
   */
  readonly retryAfter?: number;

  constructor(
    message: string = 'Rate limit exceeded',
    options: OktopostRateLimitErrorOptions = {},
  ) {
    super(message, options.statusCode ?? 429, options);
    this.name = 'OktopostRateLimitError';
    this.limit = options.limit ?? 'burst';
    this.retryAfter = options.retryAfter;
  }
}

/**
 * The response headers did not arrive within `timeout`, or the body did not (for a 3xx, 401, 403,
 * 404 or 429 the error of that status is thrown instead). `statusCode` and `requestId` are set when
 * the headers arrived. At `timeout` the client aborts the signal it gave `fetch` and waits for a
 * zero-delay timer. `cause` is the error the `fetch` or its body read rejected with when it
 * rejects before that timer fires, as a `fetch` that honors the signal does; otherwise `cause` is
 * the abort reason, and what the `fetch` does later is ignored.
 */
export class OktopostTimeoutError extends OktopostError {
  constructor(
    message: string = 'Request timed out',
    statusCode?: number,
    options?: OktopostErrorOptions,
  ) {
    super(message, statusCode, options);
    this.name = 'OktopostTimeoutError';
  }
}

/**
 * The caller's `signal` (`CallOptions.signal`) aborted the call: while it waited for the client's
 * throttle, during the request or its body read, or while it waited to be sent again. `cause` is
 * the signal's `reason`, such as a `DOMException` named `TimeoutError` for `AbortSignal.timeout()`.
 * The call is not sent again. `statusCode` and `requestId` are set when the response headers had
 * arrived. A signal that aborts after the request was sent does not undo it: the API may still run
 * it, so a POST, PUT or DELETE may have saved its write.
 */
export class OktopostAbortError extends OktopostError {
  constructor(
    message: string = 'The call was aborted',
    statusCode?: number,
    options?: OktopostErrorOptions,
  ) {
    super(message, statusCode, options);
    this.name = 'OktopostAbortError';
  }
}

/**
 * The response headers arrived, but the connection failed while the client read the body (for a
 * 3xx, 401, 403, 404 or 429 the error of that status is thrown instead). The API has handled the
 * call, so a POST, PUT or DELETE may have saved its write. `cause` is what the read rejected with.
 */
export class OktopostResponseBodyError extends OktopostError {
  constructor(message: string, statusCode: number, options?: OktopostErrorOptions) {
    super(message, statusCode, options);
    this.name = 'OktopostResponseBodyError';
  }
}

export type OktopostHook = 'onRequest' | 'onResponse';

/**
 * A hook of the client threw; `cause` is what it threw. The call is not sent again. When `hook` is
 * `onRequest` nothing was sent in this attempt; when it is `onResponse` the API has answered, so a
 * write may have been saved, and `statusCode` is its status.
 */
export class OktopostHookError extends OktopostError {
  readonly hook: OktopostHook;

  constructor(
    hook: OktopostHook,
    message: string,
    statusCode?: number,
    options?: OktopostErrorOptions,
  ) {
    super(message, statusCode, options);
    this.name = 'OktopostHookError';
    this.hook = hook;
  }
}

function errorCode(error: unknown): string | undefined {
  const code: unknown = (error as { code?: unknown } | null | undefined)?.code;
  return typeof code === 'string' ? code : undefined;
}

/** The system error code on what `fetch` threw or on its `cause` (undici puts it there). */
export function systemErrorCode(fetchError: unknown): string | undefined {
  return (
    errorCode(fetchError instanceof Error ? fetchError.cause : undefined) ?? errorCode(fetchError)
  );
}

// Node.js and undici codes for a connection that was never opened, so the request was not sent.
const CONNECTION_NOT_OPENED_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT',
]);

/**
 * No response arrived: `fetch` rejected before the response headers, other than on `timeout`.
 * For example a refused or reset connection, a DNS or TLS failure, or an error thrown by a custom
 * `fetch`. `cause` is what `fetch` threw.
 */
export class OktopostConnectionError extends OktopostError {
  /**
   * The system error code on what `fetch` threw or on its `cause`, such as `ECONNREFUSED`,
   * `ENOTFOUND` or `UND_ERR_SOCKET`; undefined when there is none.
   */
  readonly code?: string;
  /**
   * `true` when the `code` says the connection was never opened: the request did not leave, so it
   * cannot have run. `false` for every other failure, an unknown one included: a POST, PUT or
   * DELETE may have saved its write. This is about the last attempt; with
   * `retryWritesOnServerError`, a write that an earlier attempt sent may have been saved.
   */
  readonly requestNotSent: boolean;

  constructor(message: string, options: { cause?: unknown } = {}) {
    super(message, undefined, options);
    this.name = 'OktopostConnectionError';
    this.code = systemErrorCode(options.cause);
    this.requestNotSent = this.code !== undefined && CONNECTION_NOT_OPENED_CODES.has(this.code);
  }
}

/**
 * The SDK refused an argument of the call, such as an empty id, a `Date` as a parameter or a path
 * without its leading `/`. Nothing was sent, so a POST, PUT or DELETE did not run. `message` names
 * the argument. `cause` is set when `JSON.stringify` threw on a value the SDK sends as JSON. An
 * invalid `timeout` or `signal` of a call throws `OktopostConfigError` instead.
 */
export class OktopostArgumentError extends OktopostError {
  constructor(message: string, options: { cause?: unknown } = {}) {
    super(message, undefined, options);
    this.name = 'OktopostArgumentError';
  }
}

/**
 * A client option is missing or invalid, thrown when the client is constructed; or an option of
 * one call (`CallOptions`) is invalid, thrown by that call before anything is sent. A call also
 * throws it when its `fetch` resolves to something that is not a `Response`, or to one that it got by
 * following a redirect. Those are the cases in which the request may have been sent already, so a
 * POST, PUT or DELETE may have saved its write; the call is not sent again.
 */
export class OktopostConfigError extends OktopostError {
  constructor(message: string) {
    super(message);
    this.name = 'OktopostConfigError';
  }
}
