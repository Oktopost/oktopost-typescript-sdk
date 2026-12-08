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

export class RateLimiter {
  private readonly releaseTimes: number[] = [];
  private readonly waiting: (() => void)[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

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
          clearTimeout(this.timer);
          this.timer = undefined;
        }
        resolve();
      });
      this.waiting.push(waiter);
      this.release();
    });
  }

  private release(): void {
    if (this.timer !== undefined) {
      return;
    }
    while (this.waiting.length > 0) {
      const now = performance.now();
      const waitMs = this.msUntilFree(now);
      if (waitMs > 0) {
        this.timer = setTimeout(() => {
          this.timer = undefined;
          this.release();
        }, Math.ceil(waitMs));
        return;
      }
      this.releaseTimes.push(now);
      this.waiting.shift()?.();
    }
  }

  private msUntilFree(now: number): number {
    while (this.releaseTimes.length > 0 && this.releaseTimes[0] <= now - WINDOW_MS) {
      this.releaseTimes.shift();
    }
    const last = this.releaseTimes.at(-1);
    const spacingWaitMs = last === undefined ? 0 : last + MIN_INTERVAL_MS - now;
    const windowWaitMs =
      this.releaseTimes.length >= WINDOW_LIMIT
        ? this.releaseTimes[this.releaseTimes.length - WINDOW_LIMIT] + WINDOW_MS - now
        : 0;
    return Math.max(spacingWaitMs, windowWaitMs);
  }
}
