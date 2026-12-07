import {
  OktopostError,
  OktopostRateLimitError,
  OktopostAuthError,
  OktopostPermissionError,
  OktopostNotFoundError,
  OktopostTimeoutError,
  OktopostResponseBodyError,
  OktopostHookError,
  OktopostConnectionError,
} from './errors.js';

export interface RetryConfig {
  maxRetries: number;
  baseDelayMs?: number;
  maxRateLimitWaitMs?: number;
  /** The request is safe to send again whatever happened to it: a GET. */
  idempotent?: boolean;
  /** Send the request again after a 5xx answer even when it is not idempotent. */
  retryWritesOnServerError?: boolean;
}

const DEFAULT_MAX_RATE_LIMIT_WAIT_MS = 60_000;
const MAX_BACKOFF_MS = 60_000;
// Node.js treats a setTimeout delay above this limit as 1 ms.
export const MAX_TIMER_DELAY_MS = 2_147_483_647;
const FIRST_CLIENT_ERROR_STATUS = 400;
const FIRST_SERVER_ERROR_STATUS = 500;
// Node.js and undici codes for a connection that was never opened, so the request was not sent.
const CONNECTION_NOT_OPENED_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT',
]);

export async function retryWithBackoff<T>(fn: () => Promise<T>, config: RetryConfig): Promise<T> {
  const {
    maxRetries,
    baseDelayMs = 1_000,
    maxRateLimitWaitMs = DEFAULT_MAX_RATE_LIMIT_WAIT_MS,
    idempotent = false,
    retryWritesOnServerError = false,
  } = config;
  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (
        error instanceof OktopostAuthError ||
        error instanceof OktopostPermissionError ||
        error instanceof OktopostNotFoundError ||
        error instanceof OktopostHookError
      ) {
        throw error;
      }

      if (error instanceof OktopostRateLimitError) {
        const waitMs = rateLimitWaitMs(error, maxRateLimitWaitMs);
        if (attempt >= maxRetries || waitMs === undefined) {
          throw error;
        }
        attempt++;
        await sleep(waitMs);
        continue;
      }

      if (!mayResend(error, idempotent, retryWritesOnServerError) || attempt >= maxRetries) {
        throw error;
      }

      attempt++;
      await sleep(backoffMs(attempt, baseDelayMs));
    }
  }
}

function mayResend(
  error: unknown,
  idempotent: boolean,
  retryWritesOnServerError: boolean,
): boolean {
  const statusCode = error instanceof OktopostError ? error.statusCode : undefined;
  if (statusCode === undefined) {
    return idempotent || connectionNotOpened(error);
  }
  if (statusCode >= FIRST_SERVER_ERROR_STATUS) {
    return idempotent || retryWritesOnServerError;
  }
  const bodyUnread =
    error instanceof OktopostTimeoutError || error instanceof OktopostResponseBodyError;
  return idempotent && bodyUnread && statusCode < FIRST_CLIENT_ERROR_STATUS;
}

function connectionNotOpened(error: unknown): boolean {
  return (
    error instanceof OktopostConnectionError &&
    error.code !== undefined &&
    CONNECTION_NOT_OPENED_CODES.has(error.code)
  );
}

function rateLimitWaitMs(
  error: OktopostRateLimitError,
  maxRateLimitWaitMs: number,
): number | undefined {
  if (error.retryAfter === undefined) {
    return undefined;
  }
  const retryAfterMs = error.retryAfter * 1_000;
  const maxWaitMs = Math.min(maxRateLimitWaitMs, MAX_TIMER_DELAY_MS);
  return retryAfterMs >= 0 && retryAfterMs <= maxWaitMs ? retryAfterMs : undefined;
}

function backoffMs(attempt: number, baseDelayMs: number): number {
  return Math.min(baseDelayMs * Math.pow(2, attempt - 1) + Math.random() * 1_000, MAX_BACKOFF_MS);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
