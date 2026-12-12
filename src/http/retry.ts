import { delay } from './abort.js';
import { MAX_TIMER_DELAY_MS } from './config.js';
import {
  OktopostAbortError,
  OktopostError,
  OktopostRateLimitError,
  OktopostTimeoutError,
  OktopostResponseBodyError,
  OktopostHookError,
  OktopostConnectionError,
} from './errors.js';

export interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxRateLimitWaitMs: number;
  /** The request is safe to send again whatever happened to it: a GET. */
  idempotent: boolean;
  /** Send the request again after a 5xx answer even when it is not idempotent. */
  retryWritesOnServerError: boolean;
  signal?: AbortSignal;
}

const MAX_BACKOFF_MS = 60_000;
const FIRST_CLIENT_ERROR_STATUS = 400;
const FIRST_SERVER_ERROR_STATUS = 500;

export async function retryWithBackoff<T>(
  fn: (attempt: number) => Promise<T>,
  config: RetryConfig,
): Promise<T> {
  const {
    maxRetries,
    baseDelayMs,
    maxRateLimitWaitMs,
    idempotent,
    retryWritesOnServerError,
    signal,
  } = config;
  let retries = 0;

  while (true) {
    try {
      return await fn(retries + 1);
    } catch (error) {
      if (error instanceof OktopostHookError || error instanceof OktopostAbortError) {
        throw error;
      }

      if (error instanceof OktopostRateLimitError) {
        const waitMs = rateLimitWaitMs(error, maxRateLimitWaitMs);
        if (retries >= maxRetries || waitMs === undefined) {
          throw error;
        }
        retries++;
        await delay(waitMs, signal);
        continue;
      }

      if (!mayResend(error, idempotent, retryWritesOnServerError) || retries >= maxRetries) {
        throw error;
      }

      retries++;
      await delay(backoffMs(retries, baseDelayMs), signal);
    }
  }
}

function mayResend(
  error: unknown,
  idempotent: boolean,
  retryWritesOnServerError: boolean,
): boolean {
  if (!(error instanceof OktopostError)) {
    return false;
  }
  const { statusCode } = error;
  if (statusCode !== undefined && statusCode >= FIRST_SERVER_ERROR_STATUS) {
    return idempotent || retryWritesOnServerError;
  }
  if (error instanceof OktopostConnectionError) {
    return idempotent || error.requestNotSent;
  }
  const gotNoBody =
    error instanceof OktopostTimeoutError || error instanceof OktopostResponseBodyError;
  return (
    idempotent && gotNoBody && (statusCode === undefined || statusCode < FIRST_CLIENT_ERROR_STATUS)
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
  return retryAfterMs <= maxWaitMs ? retryAfterMs : undefined;
}

function backoffMs(attempt: number, baseDelayMs: number): number {
  return Math.min(baseDelayMs * Math.pow(2, attempt - 1) + Math.random() * 1_000, MAX_BACKOFF_MS);
}
