import { Oktopost, type OktopostConfig } from '../../../src/client.js';
import { OktopostAbortError } from '../../../src/http/errors.js';
import { rateLimiterCount } from '../../../src/http/rate-limiter.js';
import { id } from '../../helpers/id.js';
import { publicMethodNames } from '../../helpers/public-methods.js';

const ME = {
  Result: true,
  User: { Id: '00A000000000001', Name: 'Ann Lee', Email: 'ann@example.com' },
  Account: { Id: '001000000000001', Name: 'Example Inc' },
};
const ACCOUNT = '001000000000001';
const realSetTimeout = globalThis.setTimeout;
const realSetImmediate = globalThis.setImmediate;
// vi.advanceTimersByTimeAsync waits a real macrotask after each fake timer it fires, so a test that
// spaces 103 calls fires 103 timers and waits 103 macrotasks, which a loaded machine stretches.
const FIRES_A_TIMER_PER_CALL_MS = 30_000;

type Sent = Array<[client: string, at: number]>;

/** A client named `name` with its own API key, whose fetch records when each call went out. */
function clientOf(sent: Sent, name: string, config: Partial<OktopostConfig> = {}): Oktopost {
  return new Oktopost({
    accountId: ACCOUNT,
    apiKey: `${name}-api-key`,
    maxRetries: 0,
    fetch: async () => {
      sent.push([name, performance.now()]);
      return Response.json(ME);
    },
    ...config,
  });
}

/** Whether `call` settles before the event loop turns, that is, without waiting on a timer. */
function settlesAtOnce(call: Promise<unknown>): Promise<boolean> {
  return Promise.race([
    call.then(() => true),
    new Promise<boolean>((resolve) => realSetImmediate(() => resolve(false))),
  ]);
}

function activeTimeouts(): number {
  return process.getActiveResourcesInfo().filter((resource) => resource === 'Timeout').length;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('clients of one account and base URL', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('are spaced 20 ms apart, in the order their calls were made', async () => {
    const sent: Sent = [];
    const a = clientOf(sent, 'a');
    const b = clientOf(sent, 'b');

    const calls = [a.me(), b.me(), a.me(), b.me()];
    await vi.advanceTimersByTimeAsync(60);
    await Promise.all(calls);

    expect(sent).toEqual([
      ['a', 0],
      ['b', 20],
      ['a', 40],
      ['b', 60],
    ]);
  });

  it(
    'get 102 calls in 6 s between them',
    async () => {
      const sent: Sent = [];
      const a = clientOf(sent, 'a');
      const b = clientOf(sent, 'b');

      const calls = Array.from({ length: 103 }, (_, index) => (index % 2 === 0 ? a : b).me());
      await vi.advanceTimersByTimeAsync(5_999);
      expect(sent).toHaveLength(102);
      await vi.advanceTimersByTimeAsync(1);
      await Promise.all(calls);

      expect(sent).toHaveLength(103);
      expect(sent.at(-1)).toEqual(['a', 6_000]);
    },
    FIRES_A_TIMER_PER_CALL_MS,
  );

  it('share the throttle when their baseUrl names the same server in another way', async () => {
    const sent: Sent = [];
    const clients = [
      clientOf(sent, 'default'),
      clientOf(sent, 'upper case', { baseUrl: 'HTTPS://API.OKTOPOST.COM/v2' }),
      clientOf(sent, 'default port', { baseUrl: 'https://api.oktopost.com:443/v2/' }),
    ];

    const calls = clients.map((client) => client.me());
    await vi.advanceTimersByTimeAsync(40);
    await Promise.all(calls);

    expect(sent).toEqual([
      ['default', 0],
      ['upper case', 20],
      ['default port', 40],
    ]);
  });

  it('do not hold the clients of other accounts or of another base URL', async () => {
    const sent: Sent = [];
    const clients = [
      clientOf(sent, 'us'),
      clientOf(sent, 'eu', { region: 'eu' }),
      clientOf(sent, 'other account', { accountId: '001000000000002' }),
    ];

    const calls = clients.map((client) => client.me());
    await vi.advanceTimersByTimeAsync(0);
    await Promise.all(calls);

    expect(sent).toEqual([
      ['us', 0],
      ['eu', 0],
      ['other account', 0],
    ]);
  });

  it('are forgotten once they made no call within the window', async () => {
    const sent: Sent = [];
    const busy = clientOf(sent, 'busy', { accountId: '001000000000002' });
    const once = (index: number) => clientOf(sent, 'once', { accountId: id('001', index) });

    await Promise.all(Array.from({ length: 100 }, (_, index) => once(1_000 + index).me()));
    expect(rateLimiterCount()).toBe(100);
    await vi.advanceTimersByTimeAsync(5_990);
    await busy.me();
    await vi.advanceTimersByTimeAsync(10);
    await clientOf(sent, 'late', { accountId: '001000000000003' }).me();
    const busyAgain = busy.me();
    await vi.advanceTimersByTimeAsync(10);
    await busyAgain;

    expect(rateLimiterCount()).toBe(2);
    expect(sent.slice(-3)).toEqual([
      ['busy', 5_990],
      ['late', 6_000],
      ['busy', 6_010],
    ]);
  });
});

describe('a clock that fake timers install', () => {
  describe('does not share history with an earlier fake clock that also started at 0', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it('so a call goes out at once in the first test', async () => {
      const sent: Sent = [];
      await clientOf(sent, 'first').me();
      expect(sent).toEqual([['first', 0]]);
    }, 1_000);

    it('and at once in the next test', async () => {
      const sent: Sent = [];
      await clientOf(sent, 'second').me();
      expect(sent).toEqual([['second', 0]]);
    }, 1_000);

    it('and at once after the next test advanced its clock less than the spacing', async () => {
      const sent: Sent = [];
      await vi.advanceTimersByTimeAsync(10);
      await clientOf(sent, 'third').me();
      expect(sent).toEqual([['third', 10]]);
    }, 1_000);
  });

  it(
    'does not hold a later real-timer call for the calls made on it',
    async () => {
      const realStart = performance.now();
      vi.useFakeTimers();
      vi.advanceTimersByTime(realStart);
      const sent: Sent = [];
      const fakeCalls = Array.from({ length: 102 }, () => clientOf(sent, 'fake').me());
      await vi.advanceTimersByTimeAsync(2_100);
      await Promise.all(fakeCalls);
      vi.useRealTimers();

      const start = performance.now();
      await clientOf(sent, 'real').me();

      expect(sent).toHaveLength(103);
      expect(performance.now() - start).toBeLessThan(1_000);
    },
    FIRES_A_TIMER_PER_CALL_MS,
  );

  it('lets a call through at once when it is installed after real calls, and real calls after it', async () => {
    const sent: Sent = [];
    await clientOf(sent, 'real').me();
    vi.useFakeTimers();
    await clientOf(sent, 'fake').me();
    vi.useRealTimers();
    await clientOf(sent, 'real again').me();

    expect(sent.map(([name]) => name)).toEqual(['real', 'fake', 'real again']);
  }, 1_000);

  it('lets calls queued on the real clock go out on real timers while it is installed, and hold no later call', async () => {
    const sent: Sent = [];
    const account = { accountId: '001000000000008' };
    const queued = ['first', 'second', 'third'].map((name) => clientOf(sent, name, account).me());
    vi.useFakeTimers();
    await clientOf(sent, 'fake', account).me();
    await new Promise((resolve) => realSetTimeout(resolve, 60));
    vi.useRealTimers();
    await clientOf(sent, 'later', account).me();
    await Promise.all(queued);

    const names = sent.map(([name]) => name);
    expect(names).toContain('fake');
    expect(names.filter((name) => name !== 'fake')).toEqual(['first', 'second', 'third', 'later']);
  }, 1_000);

  it('keeps its throttle apart from the real one when it leaves performance real', async () => {
    const sent: Sent = [];
    const account = { accountId: '001000000000009' };
    vi.spyOn(performance, 'now').mockReturnValue(performance.now());
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await clientOf(sent, 'fake', account).me();
    void clientOf(sent, 'left waiting', account).me();
    vi.useRealTimers();
    await clientOf(sent, 'real', account).me();

    expect(sent.map(([name]) => name)).toEqual(['fake', 'real']);
  }, 1_000);

  it('lets per-call clients go out as the test advances it 20 ms, also when it leaves performance real', async () => {
    const sent: Sent = [];
    const account = { accountId: '001000000000010' };
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await clientOf(sent, 'first', account).me();
    const second = clientOf(sent, 'second', account).me();
    await vi.advanceTimersByTimeAsync(20);
    await second;

    expect(sent.map(([name]) => name)).toEqual(['first', 'second']);
  }, 1_000);

  it('keeps the spacing of calls queued on the real clock when it is advanced far ahead', async () => {
    const realNow = performance.now.bind(performance);
    const sentAt = new Map<string, number>();
    const client = (name: string) =>
      new Oktopost({
        accountId: '001000000000014',
        apiKey: 'key',
        maxRetries: 0,
        fetch: async () => {
          sentAt.set(name, realNow());
          return Response.json(ME);
        },
      });
    const queued = [client('first').me(), client('second').me()];
    vi.useFakeTimers();
    vi.advanceTimersByTime(1_000_000);
    await Promise.all(queued);
    vi.useRealTimers();
    await client('later').me();

    expect(sentAt.get('later')! - sentAt.get('second')!).toBeGreaterThanOrEqual(19);
  }, 1_000);

  it('lets an aborted call queued on the real clock free its timer while one that leaves native timers alone is installed', async () => {
    const sent: Sent = [];
    const account = { accountId: '001000000000015' };
    vi.spyOn(performance, 'now').mockReturnValue(performance.now());
    await clientOf(sent, 'first', account).me();
    const controller = new AbortController();
    const aborted = clientOf(sent, 'aborted', account)
      .me({ signal: controller.signal })
      .catch((error: unknown) => error);
    await new Promise((resolve) => realSetImmediate(resolve));
    vi.useFakeTimers({ shouldClearNativeTimers: false });
    const timeoutsBefore = activeTimeouts();
    controller.abort();

    expect(activeTimeouts()).toBe(timeoutsBefore - 1);
    expect(await aborted).toBeInstanceOf(OktopostAbortError);
    expect(sent.map(([name]) => name)).toEqual(['first']);
  });
});

describe('a performance.now() spy', () => {
  it('that goes back does not hold the next call until it catches up', async () => {
    const sent: Sent = [];
    const account = { accountId: '001000000000011' };
    await clientOf(sent, 'real', account).me();
    vi.spyOn(performance, 'now').mockReturnValue(0);

    expect(await settlesAtOnce(clientOf(sent, 'spied', account).me())).toBe(true);
  });

  it('that jumps ahead for one call does not hold the calls made after it is restored', async () => {
    const sent: Sent = [];
    const account = { accountId: '001000000000012' };
    const spy = vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 1_000_000);
    await clientOf(sent, 'spied', account).me();
    spy.mockRestore();

    expect(await settlesAtOnce(clientOf(sent, 'real', account).me())).toBe(true);
  });
});

describe('a call left waiting on a fake clock that a test removed', { shuffle: false }, () => {
  const sent: string[] = [];
  let test = '';
  const client = () =>
    new Oktopost({
      accountId: ACCOUNT,
      apiKey: 'key',
      maxRetries: 0,
      fetch: async () => {
        sent.push(test);
        return Response.json(ME);
      },
    });

  it('stays unsent in its own test', async () => {
    test = 'A';
    vi.useFakeTimers();
    const first = client().me();
    void client().me();
    await first;

    expect(sent).toEqual(['A']);
  });

  it('and is not sent during the next test', async () => {
    test = 'B';
    await client().me();
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(sent).toEqual(['A', 'B']);
  });
});

it('a call left waiting on a fake clock that a test removed does not hold later calls of a client with its own throttle', async () => {
  const sent: Sent = [];
  const client = clientOf(sent, 'own', { shareThrottle: false });
  vi.useFakeTimers();
  await client.me();
  void client.me();
  vi.useRealTimers();

  await client.me();

  expect(sent).toHaveLength(2);
}, 1_000);

describe('a frozen performance clock with real timers, as fake timers that leave setTimeout real give', () => {
  function freezeClock() {
    const realNow = performance.now.bind(performance);
    vi.useFakeTimers({ toFake: ['performance', 'Date'] });
    vi.setSystemTime(new Date(2026, 8, 7, 12));
    return realNow;
  }

  it('starts with an empty throttle, so a call goes out at once after a real call on the account', async () => {
    const sent: Sent = [];
    const account = { accountId: '001000000000016' };
    await clientOf(sent, 'real', account).me();
    freezeClock();

    expect(await settlesAtOnce(clientOf(sent, 'frozen', account).me())).toBe(true);
  });

  it('still spaces the calls of clients of one account in real time', async () => {
    const realNow = freezeClock();
    const sentAt: number[] = [];
    const client = () =>
      new Oktopost({
        accountId: ACCOUNT,
        apiKey: 'key',
        maxRetries: 0,
        fetch: async () => {
          sentAt.push(realNow());
          return Response.json(ME);
        },
      });

    for (let call = 0; call < 3; call += 1) {
      await client().me();
    }

    expect(sentAt).toHaveLength(3);
    expect(sentAt[1] - sentAt[0]).toBeGreaterThanOrEqual(19);
    expect(sentAt[2] - sentAt[1]).toBeGreaterThanOrEqual(19);
  }, 1_500);

  it('still spaces the calls of one client', async () => {
    const realNow = freezeClock();
    const sentAt: number[] = [];
    const client = new Oktopost({
      accountId: ACCOUNT,
      apiKey: 'key',
      maxRetries: 0,
      shareThrottle: false,
      fetch: async () => {
        sentAt.push(realNow());
        return Response.json(ME);
      },
    });

    await Promise.all([client.me(), client.me(), client.me()]);

    expect(sentAt).toHaveLength(3);
    expect(sentAt[2] - sentAt[0]).toBeGreaterThanOrEqual(39);
  }, 1_500);

  it(
    'spaces the calls 20 ms and 102 in 6 s apart on the time its timers wait, from a clock frozen above 0',
    async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
      vi.spyOn(performance, 'now').mockReturnValue(1_000);
      const start = Date.now();
      const sentAt: number[] = [];
      const client = () =>
        new Oktopost({
          accountId: '001000000000013',
          apiKey: 'key',
          maxRetries: 0,
          fetch: async () => {
            sentAt.push(Date.now() - start);
            return Response.json(ME);
          },
        });

      const calls = Array.from({ length: 103 }, () => client().me());
      await vi.advanceTimersByTimeAsync(6_000);
      await Promise.all(calls);

      expect(sentAt.slice(0, 4)).toEqual([0, 20, 40, 60]);
      expect(sentAt.slice(100)).toEqual([2_000, 2_020, 6_000]);
    },
    FIRES_A_TIMER_PER_CALL_MS,
  );
});

describe('an event loop blocked for longer than the window while calls wait', () => {
  it('still sends the waiting calls first, in the order they were made', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const start = Date.now();
    let blockedMs = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => Date.now() - start + blockedMs);
    const sent: Sent = [];
    const call = (name: string) => clientOf(sent, name).me();

    const waiting = ['first', 'second', 'third'].map(call);
    await vi.advanceTimersByTimeAsync(0);
    blockedMs = 6_500;
    const later = call('later');
    await vi.advanceTimersByTimeAsync(60);
    await Promise.all([...waiting, later]);

    expect(sent.map(([name]) => name)).toEqual(['first', 'second', 'third', 'later']);
  });
});

describe('a clock that reads less time than its timer waited', () => {
  it('does not let a call out before 20 ms on that clock, as when a real timer fires 1 ms early', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const start = Date.now();
    let lagMs = 1;
    vi.spyOn(performance, 'now').mockImplementation(() => 1_000 + Date.now() - start + lagMs);
    const sentAt: number[] = [];
    const client = () =>
      new Oktopost({
        accountId: '001000000000017',
        apiKey: 'key',
        maxRetries: 0,
        fetch: async () => {
          sentAt.push(Date.now() - start);
          return Response.json(ME);
        },
      });

    await client().me();
    const second = client().me();
    await vi.advanceTimersByTimeAsync(0);
    lagMs = 0;
    await vi.advanceTimersByTimeAsync(21);
    await second;

    expect(sentAt).toEqual([0, 21]);
  });
});

describe('shareThrottle: false', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('gives each client of one account its own throttle', async () => {
    const sent: Sent = [];
    const a = clientOf(sent, 'a', { shareThrottle: false });
    const b = clientOf(sent, 'b', { shareThrottle: false });
    const shared = clientOf(sent, 'shared');

    const calls = [a.me(), b.me(), shared.me(), a.me(), b.me()];
    await vi.advanceTimersByTimeAsync(20);
    await Promise.all(calls);

    expect(sent).toEqual([
      ['a', 0],
      ['b', 0],
      ['shared', 0],
      ['a', 20],
      ['b', 20],
    ]);
  });

  it(
    'keeps the spacing and the 102 calls in 6 s for the calls of one client',
    async () => {
      const sent: Sent = [];
      const client = clientOf(sent, 'a', { shareThrottle: false });

      const calls = Array.from({ length: 103 }, () => client.me());
      await vi.advanceTimersByTimeAsync(5_999);
      expect(sent).toHaveLength(102);
      expect(sent[1]).toEqual(['a', 20]);
      await vi.advanceTimersByTimeAsync(1);
      await Promise.all(calls);

      expect(sent.at(-1)).toEqual(['a', 6_000]);
    },
    FIRES_A_TIMER_PER_CALL_MS,
  );

  it('spaces the calls of every namespace of one client', async () => {
    const sentAt: number[] = [];
    const client = clientOf([], 'a', {
      shareThrottle: false,
      fetch: async () => {
        sentAt.push(performance.now());
        return Response.json({ ...ME, Items: [], Total: 0 });
      },
    });
    const callOf: Record<string, () => Promise<unknown>> = {
      account: () => client.account.users.list(),
      advocacy: () => client.advocacy.boards.list(),
      analytics: () => client.analytics.dashboards.list(),
      approvals: () => client.approvals.workflows.list(),
      events: () => client.events.webhooks.list(),
      inbox: () => client.inbox.cannedResponses.list(),
      leads: () => client.leads.leads.list(),
      media: () => client.media.folders.list(),
      publishing: () => client.publishing.tags.list(),
      streams: () => client.streams.tabs.list(),
    };
    const namespaces = new Set(publicMethodNames(client).map((name) => name.split('.')[0]));
    expect(Object.keys(callOf)).toEqual([...namespaces].sort());

    const calls = [client.me(), ...Object.values(callOf).map((call) => call())];
    await vi.advanceTimersByTimeAsync(200);
    await Promise.all(calls);

    expect(sentAt).toEqual([0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200]);
  });

  it('lets a client per call go out without advancing the fake clock', async () => {
    const sent: Sent = [];

    await clientOf(sent, 'first', { shareThrottle: false }).me();
    await clientOf(sent, 'second', { shareThrottle: false }).me();

    expect(sent).toEqual([
      ['first', 0],
      ['second', 0],
    ]);
  }, 1_000);
});
