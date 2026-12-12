import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { createFakeApi } from '../../helpers/fake-api.js';

it('me resolves to the user and the account, without Result', async () => {
  // MeController::indexAction (MeController.php:7-18).
  const me = {
    User: {
      Id: '00A000000000001',
      Name: 'Ann Lee',
      Email: 'ann@example.com',
      LastLogin: '2026-12-01 09:30:00',
    },
    Account: { Id: '001000000000001', Name: 'Example Inc' },
  };
  const api = createFakeApi([{ Result: true, ...me }]);

  const result = await api.client.me();

  expect(result).toStrictEqual(me);
});

describe('a page without its list or its Total', () => {
  const webhooks = (client: Oktopost) => client.events.webhooks.list();
  const conversations = (client: Oktopost) => client.inbox.conversations.list();
  const exports = (client: Oktopost) => client.analytics.exports.list();
  const customEvents = (client: Oktopost) => client.publishing.calendar.customEvents.list();
  it.each([
    { list: webhooks, sent: { Items: [] }, problem: "GET /webhook (status 200) has no 'Total'" },
    {
      list: webhooks,
      sent: { Items: {}, Total: 0 },
      problem: "GET /webhook (status 200) has no list in 'Items'",
    },
    {
      list: conversations,
      sent: { Conversations: { Items: [] } },
      problem: "GET /conversation (status 200) has no 'Total'",
    },
    { list: exports, sent: { Exports: [] }, problem: "GET /bi-export (status 200) has no 'Total'" },
    {
      list: customEvents,
      sent: { Items: [] },
      problem: "GET /calendar/custom-events (status 200) has no 'Total'",
    },
  ])('rejects a page when the response from $problem', async ({ list, sent, problem }) => {
    const api = createFakeApi([{ Result: true, ...sent }]);

    await expect(list(api.client)).rejects.toMatchObject({
      name: 'OktopostError',
      message: `The response from ${problem}`,
    });
  });
});
