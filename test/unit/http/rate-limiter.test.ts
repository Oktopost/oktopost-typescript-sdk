import { RateLimiter, rateLimiterFor } from '../../../src/http/rate-limiter.js';

function track(limiter: RateLimiter, count: number) {
  const acquired: number[] = [];
  const calls = Array.from({ length: count }, (_, index) =>
    limiter.acquire().then(() => {
      acquired.push(index);
    }),
  );
  return { acquired, done: Promise.all(calls) };
}

function manualClock() {
  let now = 0;
  let timers: Array<{ dueAt: number; fire: () => void }> = [];
  const clock = {
    now: () => now,
    setTimeout: (fire: () => void, delayMs: number) => {
      const timer = { dueAt: now + delayMs, fire };
      timers.push(timer);
      return timer;
    },
    clearTimeout: (timer: unknown) => {
      timers = timers.filter((pending) => pending !== timer);
    },
  };
  return {
    clock,
    /** Moves the clock on without firing a timer, as an event loop busy with other work does. */
    block(ms: number) {
      now += ms;
    },
    async runTimers() {
      while (timers.length > 0) {
        const next = timers.reduce((earliest, timer) =>
          timer.dueAt < earliest.dueAt ? timer : earliest,
        );
        timers = timers.filter((timer) => timer !== next);
        now = Math.max(now, next.dueAt);
        next.fire();
        await Promise.resolve();
      }
    },
  };
}

describe('RateLimiter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not delay the first call', async () => {
    const limiter = rateLimiterFor(Symbol('test'));
    const promise = limiter.acquire();
    await vi.advanceTimersByTimeAsync(0);
    await expect(promise).resolves.toBeUndefined();
  });

  it('spaces calls started in parallel 20 ms apart', async () => {
    const { acquired, done } = track(rateLimiterFor(Symbol('test')), 3);

    await vi.advanceTimersByTimeAsync(0);
    expect(acquired).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(19);
    expect(acquired).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(acquired).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(20);
    expect(acquired).toHaveLength(3);
    await done;
  });

  it('allows 102 calls in 6 s: the 5-second limit at 85% plus 1 s for arrival skew', async () => {
    const { acquired, done } = track(rateLimiterFor(Symbol('test')), 103);

    await vi.advanceTimersByTimeAsync(2_020);
    expect(acquired).toHaveLength(102);
    await vi.advanceTimersByTimeAsync(3_979);
    expect(acquired).toHaveLength(102);
    await vi.advanceTimersByTimeAsync(1);
    expect(acquired).toHaveLength(103);
    await done;
  });

  it('lets waiting calls through in the order they asked', async () => {
    const { acquired, done } = track(rateLimiterFor(Symbol('test')), 105);

    await vi.advanceTimersByTimeAsync(6_100);
    await done;
    expect(acquired).toEqual(Array.from({ length: 105 }, (_, index) => index));
  });

  it('keeps the spacing after the event loop was blocked', async () => {
    const time = manualClock();
    const limiter = new RateLimiter(time.clock);
    await limiter.acquire();
    const releasedAt: number[] = [];
    const calls = Array.from({ length: 11 }, () =>
      limiter.acquire().then(() => {
        releasedAt.push(time.clock.now());
      }),
    );

    time.block(150);
    await time.runTimers();
    await Promise.all(calls);

    expect(releasedAt).toEqual(Array.from({ length: 11 }, (_, index) => 150 + 20 * index));
  });

  it('does not stall when the wall clock is set back', async () => {
    const limiter = rateLimiterFor(Symbol('test'));
    await limiter.acquire();
    vi.setSystemTime(Date.now() - 60 * 60 * 1_000);

    let resolved = false;
    void limiter.acquire().then(() => {
      resolved = true;
    });
    await vi.advanceTimersByTimeAsync(20);
    expect(resolved).toBe(true);
  });
});
