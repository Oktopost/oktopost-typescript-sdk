import { vi } from 'vitest';

const realSetImmediate = globalThis.setImmediate;

/** Lets real I/O, such as a socket, run until `done()` holds; a fake clock stays where it is. */
export async function onRealTime(done: () => boolean): Promise<void> {
  while (!done()) {
    await new Promise((resolve) => realSetImmediate(resolve));
  }
}

/** What `call` resolves or rejects with, once every timer it waits on has run on the fake clock. */
export async function settledOnFakeClock(call: Promise<unknown>): Promise<unknown> {
  const outcome = call.then(
    (value) => value,
    (error: unknown) => error,
  );
  await vi.runAllTimersAsync();
  return outcome;
}
