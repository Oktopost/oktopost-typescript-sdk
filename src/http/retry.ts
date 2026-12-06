import {
  OktopostError,
  OktopostRateLimitError,
  OktopostAuthError,
  OktopostPermissionError,
  OktopostNotFoundError,
  OktopostTimeoutError,
  ResponseBodyReadError,
} from './errors.js';

export interface RetryConfig {
  maxRetries: number;
  baseDelayMs?: number;
  maxRateLimitWaitMs?: number;
  idempotent?: boolean;
}

const DEFAULT_MAX_RATE_LIMIT_WAIT_MS = 60_000;
const MAX_BACKOFF_MS = 60_000;
// Node.js treats a setTimeout delay above this limit as 1 ms.
const MAX_TIMER_DELAY_MS = 2_147_483_647;

export async function retryWithBackoff<T>(fn: () => Promise<T>, config: RetryConfig): Promise<T> {
  const {
    maxRetries,
    baseDelayMs = 1_000,
    maxRateLimitWaitMs = DEFAULT_MAX_RATE_LIMIT_WAIT_MS,
    idempotent = false,
  } = config;
  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (
        error instanceof OktopostAuthError ||
        error instanceof OktopostPermissionError ||
        error instanceof OktopostNotFoundError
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

      if (error instanceof OktopostError && error.statusCode !== undefined) {
        const bodyUnread =
          error instanceof OktopostTimeoutError || error instanceof ResponseBodyReadError;
        if (error.statusCode < 500 && !(idempotent && bodyUnread)) {
          throw error;
        }
      }

      if (attempt >= maxRetries) {
        throw error;
      }

      attempt++;
      await sleep(backoffMs(attempt, baseDelayMs));
    }
  }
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
