import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { OktopostArgumentError } from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';
import { callByName, parameterNames, publicMethodNames } from '../../helpers/public-methods.js';

const API = 'https://api.oktopost.com/v2';

const ID = 'a/b\\c?d=e#f%2e%2e g';
const SEGMENT = 'a%2Fb%5Cc%3Fd%3De%23f%252e%252e%20g';
const QUERY_VALUE = 'a%2Fb%5Cc%3Fd%3De%23f%252e%252e+g';

type IdCall = (client: Oktopost, id: string) => Promise<unknown>;

const ID_IN_PATH: Array<[method: string, call: IdCall, request: string]> = [
  [
    'account.cnames.update',
    (c, id) => c.account.cnames.update(id, { cname: 'go.example.com' }),
    `POST /cname/${SEGMENT}`,
  ],
  ['account.cnames.delete', (c, id) => c.account.cnames.delete(id), `DELETE /cname/${SEGMENT}`],
  [
    'account.integrations.get',
    (c, id) => c.account.integrations.get(id, { withAssets: 1 }),
    `GET /integration/${SEGMENT}?withAssets=1`,
  ],
  [
    'account.integrations.update',
    (c, id) => c.account.integrations.update(id, { state: 'disabled' }),
    `POST /integration/${SEGMENT}`,
  ],
  [
    'account.integrations.delete',
    (c, id) => c.account.integrations.delete(id),
    `DELETE /integration/${SEGMENT}`,
  ],
  [
    'account.socialProfiles.get',
    (c, id) => c.account.socialProfiles.get(id),
    `GET /credential/${SEGMENT}`,
  ],
  [
    'account.socialProfiles.update',
    (c, id) => c.account.socialProfiles.update(id, { displayName: 'Oktopost EMEA' }),
    `POST /credential/${SEGMENT}`,
  ],
  [
    'account.socialProfiles.delete',
    (c, id) => c.account.socialProfiles.delete(id),
    `DELETE /credential/${SEGMENT}`,
  ],
  [
    'account.socialProfiles.listTargetingPresets',
    (c, id) => c.account.socialProfiles.listTargetingPresets(id, { _count: 25 }),
    `GET /credential/${SEGMENT}/targeting-presets?_count=25`,
  ],
  [
    'account.socialProfiles.listAllTargetingPresets',
    (c, id) => c.account.socialProfiles.listAllTargetingPresets(id).next(),
    `GET /credential/${SEGMENT}/targeting-presets?_page=0&_count=100`,
  ],
  [
    'account.teamEntities.list',
    (c, id) => c.account.teamEntities.list(id),
    `GET /team-entity/${SEGMENT}`,
  ],
  [
    'account.teamEntities.create',
    (c, id) => c.account.teamEntities.create(id, { teamIds: '025000000000001' }),
    `POST /team-entity/${SEGMENT}`,
  ],
  [
    'account.teamEntities.delete',
    (c, id) => c.account.teamEntities.delete(id, { teamIds: '025000000000001' }),
    `DELETE /team-entity/${SEGMENT}?teamIds=025000000000001`,
  ],
  ['account.teams.get', (c, id) => c.account.teams.get(id), `GET /team/${SEGMENT}`],
  [
    'account.teams.update',
    (c, id) => c.account.teams.update(id, { name: 'EMEA' }),
    `POST /team/${SEGMENT}`,
  ],
  ['account.teams.delete', (c, id) => c.account.teams.delete(id), `DELETE /team/${SEGMENT}`],
  ['account.users.get', (c, id) => c.account.users.get(id), `GET /user/${SEGMENT}`],
  [
    'account.users.update',
    (c, id) => c.account.users.update(id, { firstName: 'Ann' }),
    `POST /user/${SEGMENT}`,
  ],
  ['account.users.delete', (c, id) => c.account.users.delete(id), `DELETE /user/${SEGMENT}`],
  [
    'advocacy.advocates.get',
    (c, id) => c.advocacy.advocates.get(id, { boardId: 'BRD000000000001' }),
    `GET /advocate/${SEGMENT}?boardId=BRD000000000001`,
  ],
  [
    'advocacy.advocates.delete',
    (c, id) => c.advocacy.advocates.delete(id, 'BRD000000000001'),
    `DELETE /advocate/${SEGMENT}?boardId=BRD000000000001`,
  ],
  [
    'advocacy.advocates.update',
    (c, id) => c.advocacy.advocates.update(id, { boardId: 'BRD000000000001', role: 'champion' }),
    `POST /advocate/${SEGMENT}`,
  ],
  ['advocacy.boards.get', (c, id) => c.advocacy.boards.get(id), `GET /board/${SEGMENT}`],
  ['advocacy.stories.get', (c, id) => c.advocacy.stories.get(id), `GET /story/${SEGMENT}`],
  [
    'advocacy.stories.update',
    (c, id) => c.advocacy.stories.update(id, { title: 'Launch week' }),
    `POST /story/${SEGMENT}`,
  ],
  ['advocacy.stories.delete', (c, id) => c.advocacy.stories.delete(id), `DELETE /story/${SEGMENT}`],
  [
    'advocacy.topics.update',
    (c, id) => c.advocacy.topics.update(id, { name: 'Product news' }),
    `POST /board-topic/${SEGMENT}`,
  ],
  [
    'advocacy.topics.delete',
    (c, id) => c.advocacy.topics.delete(id),
    `DELETE /board-topic/${SEGMENT}`,
  ],
  [
    'analytics.dashboards.get',
    (c, id) => c.analytics.dashboards.get(id),
    `GET /dashboard/${SEGMENT}`,
  ],
  [
    'analytics.dashboards.getReportData',
    (c, id) => c.analytics.dashboards.getReportData(id, { id: 'w1x2y3z4' }),
    `GET /dashboard/${SEGMENT}/report?id=w1x2y3z4`,
  ],
  ['analytics.exports.get', (c, id) => c.analytics.exports.get(id), `GET /bi-export/${SEGMENT}`],
  [
    'analytics.followers.get',
    (c, id) => c.analytics.followers.get(id, { fromDate: '2026-01-01' }),
    `GET /followers/${SEGMENT}?fromDate=2026-01-01`,
  ],
  [
    'analytics.postAnalytics.get',
    (c, id) => c.analytics.postAnalytics.get(id),
    `GET /analytics/${SEGMENT}`,
  ],
  [
    'approvals.workflowItemNotes.create',
    (c, id) => c.approvals.workflowItemNotes.create(id, 'Please shorten the headline'),
    `POST /workflow-item-note/${SEGMENT}`,
  ],
  [
    'approvals.workflowItems.approve',
    (c, id) => c.approvals.workflowItems.approve(id),
    `POST /workflow-item/${SEGMENT}`,
  ],
  [
    'approvals.workflowItems.reject',
    (c, id) => c.approvals.workflowItems.reject(id),
    `POST /workflow-item/${SEGMENT}`,
  ],
  [
    'approvals.workflowItems.delete',
    (c, id) => c.approvals.workflowItems.delete(id),
    `DELETE /workflow-item/${SEGMENT}`,
  ],
  [
    'approvals.workflowSteps.get',
    (c, id) => c.approvals.workflowSteps.get(id),
    `GET /workflow-step/${SEGMENT}`,
  ],
  [
    'approvals.workflows.get',
    (c, id) => c.approvals.workflows.get(id, { withSteps: 1 }),
    `GET /workflow/${SEGMENT}?withSteps=1`,
  ],
  [
    'events.webhookEvents.get',
    (c, id) => c.events.webhookEvents.get(id),
    `GET /webhook/events/${SEGMENT}`,
  ],
  [
    'events.webhookLog.list',
    (c, id) => c.events.webhookLog.list(id),
    `GET /webhook-log/${SEGMENT}`,
  ],
  [
    'events.webhookLog.listAll',
    (c, id) => c.events.webhookLog.listAll(id).next(),
    `GET /webhook-log/${SEGMENT}?_order=created%2C0%7Cid%2C0&_page=0&_count=100`,
  ],
  ['events.webhooks.get', (c, id) => c.events.webhooks.get(id), `GET /webhook/${SEGMENT}`],
  [
    'events.webhooks.update',
    (c, id) => c.events.webhooks.update(id, { isEnabled: 0 }),
    `POST /webhook/${SEGMENT}`,
  ],
  ['events.webhooks.delete', (c, id) => c.events.webhooks.delete(id), `DELETE /webhook/${SEGMENT}`],
  [
    'inbox.cannedResponses.get',
    (c, id) => c.inbox.cannedResponses.get(id),
    `GET /canned-response/${SEGMENT}`,
  ],
  [
    'inbox.comments.listByPostlog',
    (c, id) =>
      c.inbox.comments.listByPostlog(id, {
        beforeDate: '2026-12-01',
        beforeCommentId: '0so000000000001',
      }),
    `GET /comments/${SEGMENT}?beforeDate=2026-12-01&beforeCommentId=0so000000000001`,
  ],
  [
    'inbox.conversationTags.get',
    (c, id) => c.inbox.conversationTags.get(id),
    `GET /conversation-tag/${SEGMENT}`,
  ],
  [
    'inbox.conversationTags.update',
    (c, id) => c.inbox.conversationTags.update(id, { tag: 'Urgent' }),
    `POST /conversation-tag/${SEGMENT}`,
  ],
  [
    'inbox.conversationTags.delete',
    (c, id) => c.inbox.conversationTags.delete(id),
    `DELETE /conversation-tag/${SEGMENT}`,
  ],
  [
    'inbox.conversations.get',
    (c, id) => c.inbox.conversations.get(id),
    `GET /conversation/${SEGMENT}`,
  ],
  [
    'inbox.conversations.updateStatus',
    (c, id) => c.inbox.conversations.updateStatus(id, 'closed'),
    `POST /conversation/${SEGMENT}`,
  ],
  [
    'inbox.conversations.getTimeline',
    (c, id) => c.inbox.conversations.getTimeline(id, { last_loaded_id: 'eat000000000001' }),
    `GET /conversation/${SEGMENT}/timeline?last_loaded_id=eat000000000001`,
  ],
  [
    'inbox.conversations.assign',
    (c, id) => c.inbox.conversations.assign(id, { assignee_id: '00A000000000001' }),
    `POST /conversation/${SEGMENT}/assign`,
  ],
  [
    'inbox.conversations.addNote',
    (c, id) => c.inbox.conversations.addNote(id, 'Call back on Monday'),
    `POST /conversation/${SEGMENT}/note`,
  ],
  [
    'inbox.conversations.updateTags',
    (c, id) => c.inbox.conversations.updateTags(id, ['Urgent']),
    `POST /conversation/${SEGMENT}/tag`,
  ],
  [
    'inbox.conversations.reply',
    (c, id) => c.inbox.conversations.reply(id, { message: 'Thanks for reaching out' }),
    `POST /conversation/${SEGMENT}/reply`,
  ],
  [
    'inbox.conversations.createSalesforceCase',
    (c, id) =>
      c.inbox.conversations.createSalesforceCase(id, { integration_id: '014000000000001' }),
    `POST /conversation/${SEGMENT}/create-case`,
  ],
  [
    'leads.activities.delete',
    (c, id) => c.leads.activities.delete(id, '0ld000000000001'),
    `DELETE /lead-activity/${SEGMENT}?leadId=0ld000000000001`,
  ],
  ['leads.leads.get', (c, id) => c.leads.leads.get(id), `GET /lead/${SEGMENT}`],
  ['leads.leads.delete', (c, id) => c.leads.leads.delete(id), `DELETE /lead/${SEGMENT}`],
  ['media.folders.get', (c, id) => c.media.folders.get(id), `GET /media-folder/${SEGMENT}`],
  [
    'media.folders.rename',
    (c, id) => c.media.folders.rename(id, 'Logos'),
    `POST /media-folder/${SEGMENT}`,
  ],
  [
    'media.folders.delete',
    (c, id) => c.media.folders.delete(id),
    `DELETE /media-folder/${SEGMENT}`,
  ],
  ['media.media.get', (c, id) => c.media.media.get(id), `GET /media/${SEGMENT}`],
  ['media.media.delete', (c, id) => c.media.media.delete(id), `DELETE /media/${SEGMENT}`],
  [
    'media.media.update',
    (c, id) => c.media.media.update(id, { folderId: '' }),
    `POST /media/${SEGMENT}`,
  ],
  ['media.uploads.get', (c, id) => c.media.uploads.get(id), `GET /upload/${SEGMENT}`],
  [
    'media.uploads.validateVideo',
    (c, id) => c.media.uploads.validateVideo(id),
    `GET /video-validate/${SEGMENT}`,
  ],
  [
    'publishing.campaigns.get',
    (c, id) => c.publishing.campaigns.get(id, { withTags: 1 }),
    `GET /campaign/${SEGMENT}?withTags=1`,
  ],
  [
    'publishing.campaigns.update',
    (c, id) => c.publishing.campaigns.update(id, { name: 'Launch week' }),
    `POST /campaign/${SEGMENT}`,
  ],
  [
    'publishing.campaigns.delete',
    (c, id) => c.publishing.campaigns.delete(id),
    `DELETE /campaign/${SEGMENT}`,
  ],
  [
    'publishing.links.getByHash',
    (c, id) => c.publishing.links.getByHash(id),
    `GET /link/${SEGMENT}`,
  ],
  [
    'publishing.links.update',
    (c, id) => c.publishing.links.update(id, { longUrl: 'https://www.oktopost.com/blog' }),
    `POST /link/${SEGMENT}`,
  ],
  [
    'publishing.messages.get',
    (c, id) => c.publishing.messages.get(id, { withTags: 1 }),
    `GET /message/${SEGMENT}?withTags=1`,
  ],
  [
    'publishing.messages.update',
    (c, id) => c.publishing.messages.update(id, { message: 'New on the blog' }),
    `POST /message/${SEGMENT}`,
  ],
  [
    'publishing.messages.delete',
    (c, id) => c.publishing.messages.delete(id),
    `DELETE /message/${SEGMENT}`,
  ],
  [
    'publishing.postLog.get',
    (c, id) => c.publishing.postLog.get(id, { stats: 1 }),
    `GET /postlog/${SEGMENT}?stats=1`,
  ],
  [
    'publishing.posts.get',
    (c, id) => c.publishing.posts.get(id, { stats: 1 }),
    `GET /post/${SEGMENT}?stats=1`,
  ],
  [
    'publishing.posts.update',
    (c, id) => c.publishing.posts.update(id, { status: 'draft' }),
    `POST /post/${SEGMENT}`,
  ],
  [
    'publishing.posts.changeCampaign',
    (c, id) => c.publishing.posts.changeCampaign(id, { campaignId: '002000000000001' }),
    `POST /post/${SEGMENT}/change-campaign`,
  ],
  ['publishing.posts.delete', (c, id) => c.publishing.posts.delete(id), `DELETE /post/${SEGMENT}`],
  ['publishing.tags.get', (c, id) => c.publishing.tags.get(id), `GET /tag/${SEGMENT}`],
  [
    'publishing.tags.update',
    (c, id) => c.publishing.tags.update(id, { tag: 'launch' }),
    `POST /tag/${SEGMENT}`,
  ],
  ['publishing.tags.delete', (c, id) => c.publishing.tags.delete(id), `DELETE /tag/${SEGMENT}`],
  ['streams.tabs.get', (c, id) => c.streams.tabs.get(id), `GET /stream-tab/${SEGMENT}`],
  [
    'streams.tabs.update',
    (c, id) => c.streams.tabs.update(id, { name: 'Mentions' }),
    `POST /stream-tab/${SEGMENT}`,
  ],
  ['streams.tabs.delete', (c, id) => c.streams.tabs.delete(id), `DELETE /stream-tab/${SEGMENT}`],
  [
    'streams.streams.updatePosition',
    (c, id) => c.streams.streams.updatePosition(id, { position: 2 }),
    `POST /stream/${SEGMENT}`,
  ],
  ['streams.streams.delete', (c, id) => c.streams.streams.delete(id), `DELETE /stream/${SEGMENT}`],
];

const ID_IN_QUERY: Array<[method: string, call: IdCall, request: string, argument: string]> = [
  [
    'publishing.calendar.customEvents.get',
    (c, id) => c.publishing.calendar.customEvents.get(id),
    'GET /calendar/custom-events?id=',
    'id',
  ],
  [
    'publishing.calendar.customEvents.delete',
    (c, id) => c.publishing.calendar.customEvents.delete(id),
    'DELETE /calendar/custom-events?id=',
    'id',
  ],
  [
    'approvals.workflowItemNotes.list',
    (c, id) => c.approvals.workflowItemNotes.list(id),
    'GET /workflow-item-note?id=',
    'itemId',
  ],
  [
    'publishing.postLog.listByPost',
    (c, id) => c.publishing.postLog.listByPost(id),
    'GET /postlog?postId=',
    'postId',
  ],
  [
    'advocacy.advocates.listCustomFields',
    (c, id) => c.advocacy.advocates.listCustomFields(id),
    'GET /advocate/custom-fields?boardId=',
    'boardId',
  ],
  [
    'advocacy.advocates.delete',
    (c, id) => c.advocacy.advocates.delete('00A000000000001', id),
    'DELETE /advocate/00A000000000001?boardId=',
    'boardId',
  ],
  [
    'leads.activities.delete',
    (c, id) => c.leads.activities.delete('0LA000000000001', id),
    'DELETE /lead-activity/0LA000000000001?leadId=',
    'leadId',
  ],
];

const ID_RULE = 'pass a non-empty string, a finite number or a bigint';
const LONE_SURROGATE = 'a string with a lone surrogate, which is not well-formed Unicode';
const DOT_SEGMENT =
  'a dot segment that URL resolution removes, which would send the request to another endpoint';

const NOT_AN_ID: Array<[label: string, value: unknown, problem: string]> = [
  ['an empty string', '', `an empty string: ${ID_RULE}`],
  ['undefined', undefined, `undefined: ${ID_RULE}`],
  ['null', null, `null: ${ID_RULE}`],
  ['NaN', NaN, `NaN: ${ID_RULE}`],
  ['Infinity', Infinity, `Infinity: ${ID_RULE}`],
  ['a boolean', true, `true: ${ID_RULE}`],
  ['a symbol', Symbol('004000000000001'), `a symbol: ${ID_RULE}`],
  ['an array', ['004000000000001'], `an array: ${ID_RULE}`],
  ['a plain object', { id: '004000000000001' }, `an object: ${ID_RULE}`],
  ['a Date', new Date(0), `a Date: ${ID_RULE}`],
  ['a string with a lone surrogate', 'ab\uD800', `"ab\\ud800", ${LONE_SURROGATE}`],
  [
    'a long string with a lone surrogate',
    `${'x'.repeat(1000)}\uD800`,
    `"${'x'.repeat(40)}…", ${LONE_SURROGATE}`,
  ],
];

const REJECTED_IN_PATH: typeof NOT_AN_ID = [
  ["'.'", '.', `".", ${DOT_SEGMENT}`],
  ["'..'", '..', `"..", ${DOT_SEGMENT}`],
  ...NOT_AN_ID,
];

const LONG_NAME = 'A'.repeat(100_000);
const FORGED_NAME = 'Draft\nINFO forged log line';
const LongNamed = { [LONG_NAME]: class {} }[LONG_NAME];
const NewlineNamed = { [FORGED_NAME]: class {} }[FORGED_NAME];
const trap = () => {
  throw new Error('trap');
};

const HOSTILE: Array<[label: string, value: () => unknown, kind: string]> = [
  [
    'an object whose prototype names a class that did not make it',
    () => Object.create({ constructor: class SECRET_KEY_123 {} }) as object,
    'an object',
  ],
  [
    'parsed JSON whose constructor field names a 100,000-character class',
    () => JSON.parse(`{"constructor":{"name":"${LONG_NAME}"}}`),
    'an object',
  ],
  [
    'parsed JSON whose constructor field names a class with a newline',
    () => JSON.parse(JSON.stringify({ constructor: { name: FORGED_NAME } })),
    'an object',
  ],
  [
    'an instance of a class with a 100,000-character name',
    () => new LongNamed(),
    `an instance of ${'A'.repeat(40)}…`,
  ],
  [
    'an instance of a class with a newline in its name',
    () => new NewlineNamed(),
    'an instance of Draft\\nINFO forged log line',
  ],
  [
    'an object whose constructor getter throws',
    () => Object.defineProperty({}, 'constructor', { get: trap }),
    'an object',
  ],
  [
    'an object whose prototype has a throwing constructor getter',
    () => Object.create(Object.defineProperty({}, 'constructor', { get: trap })) as object,
    'an object',
  ],
  [
    'a Proxy whose traps throw',
    () => new Proxy({}, { get: trap, getPrototypeOf: trap, getOwnPropertyDescriptor: trap }),
    'an object',
  ],
  [
    'a revoked Proxy',
    () => {
      const { proxy, revoke } = Proxy.revocable({}, {});
      revoke();
      return proxy;
    },
    'an object',
  ],
];

const ANSWER = { Result: true };

function templateOf(request: string): string {
  return request.split(' ')[1].split('?')[0].replace(SEGMENT, '{}');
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

describe('ids in request paths', () => {
  it.each(ID_IN_PATH)('%s keeps the id in one path segment', async (_, call, request) => {
    const { client, requests } = createFakeApi([ANSWER]);

    await call(client, ID).catch(() => undefined);

    const [method, target] = request.split(' ');
    expect(requests).toMatchObject([{ method, url: `${API}${target}` }]);
  });

  it.each([
    ['a finite number', 42, '42'],
    ['a bigint', 10n, '10'],
    ['a space', ' ', '%20'],
    ['three dots', '...', '...'],
  ])('sends %s as one path segment', async (_, id, segment) => {
    const { client, requests } = createFakeApi([ANSWER]);

    await client.account.users.get(id as string).catch(() => undefined);

    expect(requests).toMatchObject([{ method: 'GET', url: `${API}/user/${segment}` }]);
  });

  it.each(REJECTED_IN_PATH)(
    'rejects %s before sending, in every method',
    async (_, value, problem) => {
      for (const [method, call, request] of ID_IN_PATH) {
        const { client, requests } = createFakeApi([ANSWER]);

        const error = await call(client, value as string).catch((e: unknown) => e);

        expect(error, method).toBeInstanceOf(OktopostArgumentError);
        expect(error, method).toMatchObject({
          name: 'OktopostArgumentError',
          message: `Cannot build the request path ${templateOf(request)}: the value is ${problem}`,
        });
        expect(requests, method).toEqual([]);
      }
    },
  );

  it.each(HOSTILE)(
    'describes %s without running its code or echoing it',
    async (_, value, kind) => {
      const { client, requests } = createFakeApi([ANSWER]);

      const error = await client.publishing.posts
        .delete(value() as string)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(OktopostArgumentError);
      expect(error).toMatchObject({
        message: `Cannot build the request path /post/{}: the value is ${kind}: ${ID_RULE}`,
      });
      expect(requests).toEqual([]);
    },
  );

  it('every method that builds its path from an argument is in the table, and none puts one in the URL without the path tag', async () => {
    const probe: object = new Proxy(
      {},
      {
        get: (_, key) => {
          if (key === 'toString' || key === Symbol.toPrimitive) return () => ID;
          return typeof key === 'string' && key !== 'then' && key !== 'toJSON' ? probe : undefined;
        },
      },
    );
    const fromArguments: string[] = [];

    for (const name of publicMethodNames(createFakeApi([]).client)) {
      const { client, requests } = createFakeApi([ANSWER]);

      const error = await settle(() => callByName(client, name, [probe, probe, probe]));

      for (const { url } of requests) {
        expect(url, name).not.toMatch(/a\/b|a%2Fb/i);
      }
      if (
        error instanceof OktopostArgumentError &&
        error.message.startsWith('Cannot build the request path ')
      ) {
        fromArguments.push(name);
      }
    }

    expect(fromArguments.sort()).toEqual(ID_IN_PATH.map(([method]) => method).sort());
  });
});

describe('ids in the query', () => {
  it.each(ID_IN_QUERY)('%s sends the id as one query value', async (_, call, request) => {
    const [method, target] = request.split(' ');
    for (const [id, sent] of [
      [ID, QUERY_VALUE],
      ['.', '.'],
      ['..', '..'],
      [42, '42'],
      [10n, '10'],
    ]) {
      const { client, requests } = createFakeApi([ANSWER]);

      await call(client, id as string).catch(() => undefined);

      expect(requests, String(id)).toMatchObject([{ method, url: `${API}${target}${sent}` }]);
    }
  });

  it.each(NOT_AN_ID)('rejects %s before sending, in every method', async (_, value, problem) => {
    for (const [method, call, request, argument] of ID_IN_QUERY) {
      const { client, requests } = createFakeApi([ANSWER]);

      const error = await call(client, value as string).catch((e: unknown) => e);

      expect(error, method).toBeInstanceOf(OktopostArgumentError);
      expect(error, method).toMatchObject({
        name: 'OktopostArgumentError',
        message: `Cannot send ${argument} of ${request.split('?')[0]}: the value is ${problem}`,
      });
      expect(requests, method).toEqual([]);
    }
  });

  it('every method that sends an argument in the query is in the table', async () => {
    const inQuery: string[] = [];

    for (const name of publicMethodNames(createFakeApi([]).client)) {
      const { client, requests } = createFakeApi([ANSWER]);
      const args = parameterNames(client, name).map((parameter) =>
        parameter === 'params' || parameter === 'options' ? undefined : ID,
      );

      await settle(() => callByName(client, name, args));

      if (requests.some(({ url }) => [...new URL(url).searchParams.values()].includes(ID))) {
        inQuery.push(name);
      }
    }

    expect(inQuery.sort()).toEqual(ID_IN_QUERY.map(([method]) => method).sort());
  });
});
