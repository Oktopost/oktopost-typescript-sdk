import { onAbort } from './abort.js';

const PER_SECOND_LIMIT = 60;
const PER_5_SECOND_LIMIT = 120;
const SAFETY_FACTOR = 0.85;
// The API counts calls in whole seconds as they arrive, so calls sent a full window apart can
// still land in one of its windows when the network delays some of them.
const ARRIVAL_SKEW_MARGIN_MS = 1_000;

const MIN_INTERVAL_MS = Math.ceil(1_000 / Math.floor(PER_SECOND_LIMIT * SAFETY_FACTOR));
const WINDOW_MS = 5_000 + ARRIVAL_SKEW_MARGIN_MS;
const WINDOW_LIMIT = Math.floor(PER_5_SECOND_LIMIT * SAFETY_FACTOR);
// libuv counts timers in whole milliseconds, so a Node timer can fire up to 1 ms before
// performance.now() shows its delay as passed.
const REAL_TIMER_EARLY_MS = 1;

interface Clock {
  now(): number;
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(timer: unknown): void;
}

export class RateLimiter {
  private readonly releaseTimes: number[] = [];
  private readonly waiting: (() => void)[] = [];
  private timer: unknown;
  private clockFloor = 0;

  constructor(private readonly clock: Clock) {}

  acquire(signal?: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve();
        return;
      }
      const waiter = () => {
        stopListening();
        resolve();
      };
      const stopListening = onAbort(signal, () => {
        const index = this.waiting.indexOf(waiter);
        if (index !== -1) {
          this.waiting.splice(index, 1);
        }
        if (this.waiting.length === 0) {
          this.clock.clearTimeout(this.timer);
          this.timer = undefined;
        }
        resolve();
      });
      this.waiting.push(waiter);
      this.release();
    });
  }

  /**
   * Whether nothing waits and nothing was let through within the window: a new limiter is the same.
   */
  isIdle(): boolean {
    this.forgetOutsideWindow(this.now());
    return this.waiting.length === 0 && this.releaseTimes.length === 0;
  }

  private release(): void {
    if (this.timer !== undefined) {
      return;
    }
    while (this.waiting.length > 0) {
      const now = this.now();
      const waitMs = this.msUntilFree(now);
      if (waitMs > 0) {
        const delayMs = Math.ceil(waitMs);
        this.timer = this.clock.setTimeout(() => {
          this.timer = undefined;
          // Fake timers can leave performance.now() frozen while real timers run, or real while
          // fake timers are advanced (jest's doNotFake and legacy timers, vitest's and sinon's
          // toFake). When the clock moved less than the delay, the delay is the time that passed;
          // a real timer on a real clock never qualifies.
          if (this.now() < now + delayMs - REAL_TIMER_EARLY_MS) {
            this.clockFloor = now + delayMs;
          }
          this.release();
        }, delayMs);
        return;
      }
      this.releaseTimes.push(now);
      this.waiting.shift()?.();
    }
  }

  private now(): number {
    return Math.max(this.clock.now(), this.clockFloor);
  }

  private msUntilFree(now: number): number {
    this.forgetOutsideWindow(now);
    const last = this.releaseTimes.at(-1);
    const spacingWaitMs = last === undefined ? 0 : last + MIN_INTERVAL_MS - now;
    const windowWaitMs =
      this.releaseTimes.length >= WINDOW_LIMIT
        ? this.releaseTimes[this.releaseTimes.length - WINDOW_LIMIT] + WINDOW_MS - now
        : 0;
    return Math.max(spacingWaitMs, windowWaitMs);
  }

  private forgetOutsideWindow(now: number): void {
    // A clock that goes back, such as a performance.now() spy, would otherwise hold every call
    // until it caught up with the last release.
    if ((this.releaseTimes.at(-1) ?? now) > now) {
      this.releaseTimes.length = 0;
    }
    while (this.releaseTimes.length > 0 && this.releaseTimes[0] <= now - WINDOW_MS) {
      this.releaseTimes.shift();
    }
  }
}

type LimiterKey = string | symbol;

interface ClockLimiters {
  readonly clock: Clock;
  readonly byKey: Map<LimiterKey, RateLimiter>;
  lastSweep: number;
}

// jest, vitest and sinon install a new `performance` object and new timer functions for every fake
// clock, and each clock starts where it likes. A registry per clock keeps the history of one clock
// out of the others, and its limiters wait on that clock's timers, so a call queued on one clock is
// not moved to the timers of another that a test then removes.
const limitersByClock = new WeakMap<object, WeakMap<object, ClockLimiters>>();

function currentClockLimiters(): ClockLimiters {
  const { performance: clockPerformance, setTimeout: set, clearTimeout: clear } = globalThis;
  let byTimers = limitersByClock.get(clockPerformance);
  if (byTimers === undefined) {
    byTimers = new WeakMap();
    limitersByClock.set(clockPerformance, byTimers);
  }
  let limiters = byTimers.get(set);
  if (limiters === undefined) {
    const clock: Clock = {
      now: () => clockPerformance.now(),
      setTimeout: (callback, delayMs) => set(callback, delayMs),
      clearTimeout: (timer) => clear(timer as ReturnType<typeof setTimeout>),
    };
    limiters = { clock, byKey: new Map(), lastSweep: clock.now() };
    byTimers.set(set, limiters);
  }
  return limiters;
}

/**
 * The key of the limiter that the clients sending to `baseUrl` for `accountId` share. The API
 * blocks an API user, and an IP address, for 15 minutes once it gets more than 120 calls in 5
 * seconds from them, whichever key sends them, and the clients of a process usually share an
 * address. `baseUrl` is compared as a URL, so a different case or an explicit default port is one
 * server.
 */
export function accountKey(baseUrl: string, accountId: string): string {
  return JSON.stringify([new URL(baseUrl).href, accountId]);
}

/**
 * The limiter for `key` on the current clock, created when no client has used it within the
 * window: an `accountKey()` for the clients that share one, a symbol for a client with its own.
 * Limiters that went idle are dropped at most once a window, so a process that serves many accounts
 * keeps only those it called recently.
 */
export function rateLimiterFor(key: LimiterKey): RateLimiter {
  const limiters = currentClockLimiters();
  const { clock, byKey } = limiters;
  const now = clock.now();
  if (now - limiters.lastSweep >= WINDOW_MS) {
    limiters.lastSweep = now;
    for (const [usedKey, limiter] of byKey) {
      if (limiter.isIdle()) {
        byKey.delete(usedKey);
      }
    }
  }
  let limiter = byKey.get(key);
  if (limiter === undefined) {
    limiter = new RateLimiter(clock);
    byKey.set(key, limiter);
  }
  return limiter;
}

/** @internal */
export function rateLimiterCount(): number {
  return limitersByClock.get(globalThis.performance)?.get(globalThis.setTimeout)?.byKey.size ?? 0;
}
