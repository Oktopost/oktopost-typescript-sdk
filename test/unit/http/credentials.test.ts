import { Console } from 'node:console';
import { Writable } from 'node:stream';
import { format, inspect } from 'node:util';
import { Oktopost, type OktopostConfig } from '../../../src/client.js';
import type { OktopostRequestInfo, OktopostResponseInfo } from '../../../src/http/config.js';
import { version } from '../../../package.json';

const API_KEY = 'k3y-that-stays-in-the-client';

const ME = {
  Result: true,
  User: { Id: '00A000000000001', Name: 'Ann Lee', Email: 'ann@example.com' },
  Account: { Id: '001000000000001', Name: 'Example Inc' },
};

function clientWith(config: Partial<OktopostConfig> = {}) {
  const accountId = '001000000000001';
  const sent: RequestInit[] = [];
  const client = new Oktopost({
    accountId,
    apiKey: API_KEY,
    maxRetries: 0,
    shareThrottle: false,
    fetch: async (_input, init) => {
      sent.push(init ?? {});
      return Response.json(ME);
    },
    ...config,
  });
  const basic = Buffer.from(`${accountId}:${API_KEY}`).toString('base64');
  const secretsIn = (text: string) => [API_KEY, basic].filter((secret) => text.includes(secret));
  return { client, sent, authorization: `Basic ${basic}`, secretsIn };
}

it.each(['accountId', 'apiKey'])('rejects non-string %s without printing it', (key) => {
  for (const value of [Symbol(API_KEY), 1n, { secret: API_KEY }]) {
    expect(() => clientWith({ [key]: value })).toThrowError(
      expect.objectContaining({
        name: 'OktopostConfigError',
        message: `${key} must be a string`,
      }),
    );
  }
});

/** The client, every namespace and resource below it, and what `getHttpClient()` returns. */
function publicObjects(client: Oktopost): Array<[string, object]> {
  const found: Array<[string, object]> = [
    ['client', client],
    ['client.getHttpClient()', client.getHttpClient()],
  ];
  const visit = (name: string, value: object) => {
    for (const [key, child] of Object.entries(value)) {
      if (typeof child === 'object' && child !== null) {
        found.push([`${name}.${key}`, child]);
        visit(`${name}.${key}`, child);
      }
    }
  };
  visit('client', client);
  return found;
}

/** Every value reachable through a property, enumerable or not, own or inherited, or a getter. */
function reachableValues(root: object): unknown[] {
  const seen = new Set<unknown>();
  const values: unknown[] = [];
  const visit = (value: unknown) => {
    values.push(value);
    if ((typeof value !== 'object' && typeof value !== 'function') || value === null) return;
    if (seen.has(value)) return;
    seen.add(value);
    for (
      let owner: object | null = value;
      owner !== null && owner !== Object.prototype && owner !== Function.prototype;
      owner = Object.getPrototypeOf(owner) as object | null
    ) {
      for (const key of Reflect.ownKeys(owner)) {
        const descriptor = Object.getOwnPropertyDescriptor(owner, key);
        if (descriptor && 'value' in descriptor) visit(descriptor.value);
        else if (descriptor?.get) visit(descriptor.get.call(value));
      }
    }
  };
  visit(root);
  return values;
}

function logged(value: unknown): string {
  let text = '';
  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      text += chunk.toString();
      done();
    },
  });
  new Console({ stdout: stream, stderr: stream }).log(value);
  return text;
}

it('keeps the API key and the Authorization value out of every public property', () => {
  const { client, secretsIn } = clientWith();

  const reachable = reachableValues(client)
    .concat(reachableValues(client.getHttpClient()))
    .filter((value): value is string => typeof value === 'string');

  expect(reachable.length).toBeGreaterThan(100);
  expect(reachable.filter((value) => secretsIn(value).length > 0)).toEqual([]);
});

it.each([
  ['JSON.stringify', (value: object) => JSON.stringify(value) ?? ''],
  [
    'util.inspect with hidden properties and getters',
    (value: object) => inspect(value, { showHidden: true, getters: true, depth: Infinity }),
  ],
  ['util.format %o', (value: object) => format('%o', value)],
  ['console.log', logged],
])(
  'keeps the credentials out of %s of the client, its namespaces, its resources and the http client',
  (_case, print) => {
    const { client, secretsIn } = clientWith();
    const objects = publicObjects(client);

    const leaking = objects.filter(([, value]) => secretsIn(print(value)).length > 0);

    expect(objects.length).toBeGreaterThan(50);
    expect(leaking.map(([name]) => name)).toEqual([]);
  },
);

it('gives onRequest every header but Authorization, which only fetch gets', async () => {
  const requests: OktopostRequestInfo[] = [];
  const responses: OktopostResponseInfo[] = [];
  const { client, sent, authorization, secretsIn } = clientWith({
    onRequest: (info) => requests.push(info),
    onResponse: (info) => responses.push(info),
  });

  await client.getHttpClient().post('/me', { note: 'a' });

  expect(requests).toHaveLength(1);
  expect(requests[0].headers).toEqual({
    Accept: 'application/json',
    'User-Agent': `oktopost-node/${version}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  });
  expect(sent[0].headers).toMatchObject({ ...requests[0].headers, Authorization: authorization });
  expect(secretsIn(JSON.stringify([requests, responses]))).toEqual([]);
});
