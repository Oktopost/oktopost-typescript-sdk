import { RateLimiter } from '../../../src/http/rate-limiter.js';

function track(limiter: RateLimiter, count: number) {
  const acquired: number[] = [];
  const calls = Array.from({ length: count }, (_, index) =>
    limiter.acquire().then(() => {
      acquired.push(index);
    }),
  );
  return { acquired, done: Promise.all(calls) };
}

function blockEventLoop(ms: number): void {
  const until = performance.now() + ms;
  let now = performance.now();
  while (now < until) {
    now = performance.now();
  }
}

describe('RateLimiter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not delay the first call', async () => {
    const limiter = new RateLimiter();
    const promise = limiter.acquire();
    await vi.advanceTimersByTimeAsync(0);
    await expect(promise).resolves.toBeUndefined();
  });

  it('spaces calls started in parallel 20 ms apart', async () => {
    const { acquired, done } = track(new RateLimiter(), 3);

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
    const { acquired, done } = track(new RateLimiter(), 103);

    await vi.advanceTimersByTimeAsync(2_020);
    expect(acquired).toHaveLength(102);
    await vi.advanceTimersByTimeAsync(3_979);
    expect(acquired).toHaveLength(102);
    await vi.advanceTimersByTimeAsync(1);
    expect(acquired).toHaveLength(103);
    await done;
  });

  it('lets waiting calls through in the order they asked', async () => {
    const { acquired, done } = track(new RateLimiter(), 105);

    await vi.advanceTimersByTimeAsync(6_100);
    await done;
    expect(acquired).toEqual(Array.from({ length: 105 }, (_, index) => index));
  });

  it('keeps the spacing after the event loop was blocked', async () => {
    vi.useRealTimers();
    const limiter = new RateLimiter();
    await limiter.acquire();
    const releasedAt: number[] = [];
    const calls = Array.from({ length: 11 }, () =>
      limiter.acquire().then(() => {
        releasedAt.push(performance.now());
      }),
    );

    blockEventLoop(150);
    await Promise.all(calls);

    const gaps = releasedAt.slice(1).map((time, index) => time - releasedAt[index]);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(10);
  });

  it('does not stall when the wall clock is set back', async () => {
    const limiter = new RateLimiter();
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
