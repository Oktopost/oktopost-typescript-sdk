import type { OktopostApiCodes, OktopostApiErrors } from '../types/common.js';

export type { OktopostApiCodes, OktopostApiErrors };

export type OktopostRateLimitKind = 'plan' | 'burst';

export const BODY_EXCERPT_LENGTH = 200;

export interface OktopostErrorOptions {
  cause?: unknown;
  /** The `X-Trace-ID` header of the response. */
  requestId?: string;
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

function rateLimitOf(errors: OktopostApiErrors | undefined): OktopostRateLimitKind {
  const apiErrors: unknown = isRecord(errors) ? errors.API : undefined;
  return isRecord(apiErrors) && typeof apiErrors.RateLimit === 'string' ? 'plan' : 'burst';
}

function parseRetryAfter(value: string | null | undefined): number | undefined {
  const trimmed = value?.trim();
  if (trimmed === undefined || !/^\d+$/.test(trimmed)) {
    return undefined;
  }
  const seconds = Number(trimmed);
  return Number.isSafeInteger(seconds) ? seconds : undefined;
}

export interface ResponseErrorInit {
  statusCode: number;
  /** The parsed JSON body; undefined when the body was not JSON. */
  body: unknown;
  /** The body as text, for a 429 whose body is not JSON. */
  text?: string;
  retryAfter?: string | null;
  requestId?: string;
}

/**
 * Whether the status alone picks the error's class (401, 403, 404, 429), so the error needs neither
 * a readable nor a JSON body.
 */
export function hasOwnErrorClass(statusCode: number): boolean {
  return statusCode === 401 || statusCode === 403 || statusCode === 404 || statusCode === 429;
}

/**
 * Builds the error for a response the API answered with an error status or `Result: false`: the
 * class follows the status (`hasOwnErrorClass`), and the message, `errors` and `codes` come from the
 * body.
 */
export function errorFromResponse(init: ResponseErrorInit): OktopostApiError {
  const { statusCode, body, requestId } = init;
  if (statusCode === 429) {
    return rateLimitError(init);
  }
  const options = { ...readErrorBody(body), requestId };
  const message = options.messages[0];
  switch (statusCode) {
    case 401:
      return new OktopostAuthError(message, options);
    case 403:
      return new OktopostPermissionError(message, options);
    case 404:
      return new OktopostNotFoundError(message, options);
    default: {
      const fallback =
        isRecord(body) && body.Result === false
          ? 'Unknown API error'
          : `Request failed with status ${statusCode}`;
      return new OktopostApiError(message ?? fallback, statusCode, options);
    }
  }
}

function rateLimitError(init: ResponseErrorInit): OktopostRateLimitError {
  const body = readErrorBody(init.body);
  const excerpt =
    init.body === undefined ? init.text?.trim().slice(0, BODY_EXCERPT_LENGTH) : undefined;
  return new OktopostRateLimitError(body.messages[0] || excerpt || 'Too Many Requests', {
    ...body,
    statusCode: init.statusCode,
    limit: rateLimitOf(body.errors),
    retryAfter: parseRetryAfter(init.retryAfter),
    requestId: init.requestId,
  });
}

export interface OktopostApiErrorOptions extends OktopostErrorOptions {
  /** The response's `Errors`, as the API sent it. */
  errors?: OktopostApiErrors;
  /** The response's `Codes`. */
  codes?: OktopostApiCodes;
  /** Every message the response carried. Defaults to the messages in `errors`. */
  messages?: string[];
}

/**
 * The API answered with an error: an error status, or `Result: false`. `message` is the first
 * message the API sent, `messages[0]`.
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
   * the top-level `Error` of the upload endpoint.
   */
  readonly messages: string[];

  constructor(message: string, statusCode: number, options: OktopostApiErrorOptions = {}) {
    super(message, statusCode, options);
    this.name = 'OktopostApiError';
    this.errors = options.errors;
    this.codes = options.codes;
    this.messages = options.messages ?? messagesIn(options.errors);
  }

  /**
   * The error the SDK throws for this status and JSON body (`{Result, Errors, Codes}`, or
   * `{Result, Error}` from the upload endpoint): the subclass follows the status.
   */
  static fromResponse(
    statusCode: number,
    data: {
      Result?: boolean;
      Errors?: OktopostApiErrors;
      Codes?: OktopostApiCodes;
      Error?: string;
    },
  ): OktopostApiError {
    return errorFromResponse({ statusCode, body: data });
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

/** 404: no such route, or no such entity. */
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
  statusCode?: number;
  limit?: OktopostRateLimitKind;
  retryAfter?: number;
}

export class OktopostRateLimitError extends OktopostApiError {
  /**
   * `plan`: the user's API plan (`Errors.API.RateLimit`), either its quota for the period or its
   * calls per second; `retryAfter` is 1 for the per-second rate and the time until the quota
   * resets otherwise.
   * `burst`: too many calls in a short time (`Errors.API.BurstLimit`, or a 429 without a known
   * code): a block of the user or IP, or the account-wide ceiling.
   */
  readonly limit: OktopostRateLimitKind;
  /** Seconds to wait before retrying, from the `Retry-After` header. */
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

  static fromResponse(
    statusCode: number,
    data?: { Errors?: OktopostApiErrors; Codes?: OktopostApiCodes },
    retryAfterHeader?: string | null,
    bodyText?: string,
  ): OktopostRateLimitError {
    return rateLimitError({ statusCode, body: data, text: bodyText, retryAfter: retryAfterHeader });
  }
}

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

export class OktopostResponseBodyError extends OktopostError {
  constructor(message: string, statusCode: number, options?: OktopostErrorOptions) {
    super(message, statusCode, options);
    this.name = 'OktopostResponseBodyError';
  }
}

export type OktopostHook = 'onRequest' | 'onResponse';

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

  constructor(message: string, options: { cause?: unknown } = {}) {
    super(message, undefined, options);
    this.name = 'OktopostConnectionError';
    this.code = systemErrorCode(options.cause);
  }
}

/** A client option is missing or invalid. Thrown when the client is constructed. */
export class OktopostConfigError extends OktopostError {
  constructor(message: string) {
    super(message);
    this.name = 'OktopostConfigError';
  }
}
