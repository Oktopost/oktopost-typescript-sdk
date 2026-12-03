import { parseRetryAfter } from './retry-after.js';

export type OktopostApiErrors = Record<string, Record<string, string>>;

export type OktopostRateLimitKind = 'user' | 'burst' | 'account';

export const BODY_EXCERPT_LENGTH = 200;

const RATE_LIMIT_CODES: ReadonlyArray<readonly [string, OktopostRateLimitKind]> = [
  ['RateLimit', 'user'],
  ['AccountLimit', 'account'],
  ['BurstLimit', 'burst'],
];

export class OktopostError extends Error {
  readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'OktopostError';
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstErrorMessage(errors: unknown): string | undefined {
  if (!isRecord(errors)) {
    return undefined;
  }
  for (const fieldErrors of Object.values(errors)) {
    if (!isRecord(fieldErrors)) {
      continue;
    }
    for (const message of Object.values(fieldErrors)) {
      if (typeof message === 'string' && message !== '') {
        return message;
      }
    }
  }
  return undefined;
}

export function rateLimitOf(
  errors: OktopostApiErrors | undefined,
): { limit: OktopostRateLimitKind; message: string } | undefined {
  const apiErrors: unknown = errors?.API;
  if (!isRecord(apiErrors)) {
    return undefined;
  }
  for (const [code, limit] of RATE_LIMIT_CODES) {
    const message = apiErrors[code];
    if (typeof message === 'string') {
      return { limit, message };
    }
  }
  return undefined;
}

export class OktopostApiError extends OktopostError {
  readonly errors?: OktopostApiErrors;

  constructor(message: string, statusCode: number, errors?: OktopostApiErrors) {
    super(message, statusCode);
    this.name = 'OktopostApiError';
    this.errors = errors;
  }

  static fromResponse(statusCode: number, data: { Errors?: OktopostApiErrors }): OktopostApiError {
    const apiErrorMessage =
      data.Errors?.API?.Error ?? firstErrorMessage(data.Errors) ?? 'Unknown API error';
    return new OktopostApiError(apiErrorMessage, statusCode, data.Errors);
  }
}

export class OktopostAuthError extends OktopostError {
  constructor(message: string = 'Authentication failed: invalid Account ID or API Key') {
    super(message, 401);
    this.name = 'OktopostAuthError';
  }
}

export class OktopostPermissionError extends OktopostApiError {
  constructor(message: string = 'Insufficient permissions for this resource') {
    super(message, 403);
    this.name = 'OktopostPermissionError';
  }
}

export class OktopostNotFoundError extends OktopostApiError {
  constructor(message: string = 'The requested resource was not found') {
    super(message, 404);
    this.name = 'OktopostNotFoundError';
  }
}

export interface OktopostRateLimitErrorOptions {
  statusCode?: number;
  limit?: OktopostRateLimitKind;
  retryAfter?: number;
  errors?: OktopostApiErrors;
}

export class OktopostRateLimitError extends OktopostApiError {
  /**
   * `user`: the per-user API plan limit (`Errors.API.RateLimit`).
   * `burst`: a block after too many calls in a short time (`Errors.API.BurstLimit`,
   * or a 429 without a known code).
   * `account`: the account-wide ceiling on calls in a short time (`Errors.API.AccountLimit`);
   * it does not block, so a retry soon after can pass.
   */
  readonly limit: OktopostRateLimitKind;
  /** Seconds to wait before retrying, from the `Retry-After` header. */
  readonly retryAfter?: number;

  constructor(
    message: string = 'Rate limit exceeded',
    options: OktopostRateLimitErrorOptions = {},
  ) {
    super(message, options.statusCode ?? 429, options.errors);
    this.name = 'OktopostRateLimitError';
    this.limit = options.limit ?? 'burst';
    this.retryAfter = options.retryAfter;
  }

  static fromResponse(
    statusCode: number,
    data?: { Errors?: OktopostApiErrors },
    retryAfterHeader?: string | null,
    bodyText?: string,
  ): OktopostRateLimitError {
    const rateLimit = rateLimitOf(data?.Errors);
    return new OktopostRateLimitError(
      rateLimit?.message ||
        firstErrorMessage(data?.Errors) ||
        bodyText?.trim().slice(0, BODY_EXCERPT_LENGTH) ||
        'Too Many Requests',
      {
        statusCode,
        limit: rateLimit?.limit ?? 'burst',
        retryAfter: parseRetryAfter(retryAfterHeader),
        errors: data?.Errors,
      },
    );
  }
}

export class OktopostTimeoutError extends OktopostError {
  constructor(message: string = 'Request timed out', statusCode?: number) {
    super(message, statusCode);
    this.name = 'OktopostTimeoutError';
  }
}
