import { OktopostAbortError, OktopostConfigError } from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';
import { callByName, parameterNames, publicMethodNames } from '../../helpers/public-methods.js';

const ANSWER = { Result: true };
const ID = '0X0000000000001';

// A first page that both paging styles read as having more to come: JsonResponse::query() answers
// Items and Total (library/Oktopost/Web/JsonResponse.php:240-256), and LeadActivityController
// answers Items and Next (api/modules/v2/controllers/LeadActivityController.php:109-125).
const FIRST_PAGE = {
  Result: true,
  Items: [{ Id: ID, ActivityDate: '2026-12-01 12:00:00' }],
  Total: 250,
  Next: 'kXQh9+Vb2/0sTnEw4m1aYQ==',
};

// TeamController::indexAction answers every team at once, so teams.listAll() reads one response
// (api/modules/v2/controllers/TeamController.php:78-85).
const UNPAGED_LIST_ALL = new Set(['account.teams.listAll']);

function argumentFor(parameter: string): unknown {
  return /params$/i.test(parameter) ? {} : parameter === 'tags' ? [] : ID;
}

async function settle(call: () => unknown): Promise<unknown> {
  try {
    const result = call();
    if (result !== null && typeof result === 'object' && Symbol.asyncIterator in result) {
      await (result as AsyncIterable<unknown>)[Symbol.asyncIterator]().next();
    } else {
      await result;
    }
    return undefined;
  } catch (error) {
    return error;
  }
}

const OPTIONS: Array<
  [label: string, options: () => object, ErrorClass: new (...args: never[]) => Error]
> = [
  ['an aborted signal', () => ({ signal: AbortSignal.abort() }), OktopostAbortError],
  ['an invalid timeout', () => ({ timeout: 0 }), OktopostConfigError],
];

describe('per-call options', () => {
  it.each(OPTIONS)(
    'every resource method takes them last and sends nothing with %s',
    async (_, options, ErrorClass) => {
      const names = publicMethodNames(createFakeApi([]).client);
      expect(names.length).toBeGreaterThan(150);

      for (const name of names) {
        const { client, requests } = createFakeApi([ANSWER]);
        const parameters = parameterNames(client, name);
        expect(parameters.at(-1), name).toBe('options');
        const args = parameters.slice(0, -1).map(argumentFor);

        const error = await settle(() => callByName(client, name, [...args, options()]));

        expect(error, name).toBeInstanceOf(ErrorClass);
        expect(requests, name).toEqual([]);
      }
    },
  );

  it.each(OPTIONS)(
    'me() and every BaseHttpClient method send nothing with %s',
    async (_, options, ErrorClass) => {
      const { client, requests } = createFakeApi([ANSWER, ANSWER, ANSWER, ANSWER, ANSWER, ANSWER]);
      const http = client.getHttpClient();
      const calls: Array<[string, () => Promise<unknown>]> = [
        ['me', () => client.me(options())],
        ['get', () => http.get('/me', undefined, options())],
        ['post', () => http.post('/tag', { tag: 'Launch' }, options())],
        ['put', () => http.put('/calendar/custom-events', { id: ID }, options())],
        ['delete', () => http.delete(`/tag/${ID}`, undefined, options())],
        ['request', () => http.request('PUT', '/calendar/custom-events', { ...options() })],
      ];

      for (const [name, call] of calls) {
        const error = await settle(call);

        expect(error, name).toBeInstanceOf(ErrorClass);
      }
      expect(requests).toEqual([]);
    },
  );

  it('every listAll sends each page with them, so its signal stops it before the next page', async () => {
    const names = publicMethodNames(createFakeApi([]).client).filter(
      (name) => /\.listAll\w*$/.test(name) && !UNPAGED_LIST_ALL.has(name),
    );
    expect(names.length).toBeGreaterThan(15);

    for (const name of names) {
      const { client, requests } = createFakeApi([FIRST_PAGE]);
      const controller = new AbortController();
      const args = parameterNames(client, name).slice(0, -1).map(argumentFor);
      const pages = callByName(client, name, [...args, { signal: controller.signal }]);
      const items = (pages as AsyncIterable<unknown>)[Symbol.asyncIterator]();

      await items.next();
      controller.abort('stop');
      const error = await items.next().catch((e: unknown) => e);

      expect(error, name).toBeInstanceOf(OktopostAbortError);
      expect(requests, name).toHaveLength(1);
    }
  });
});
