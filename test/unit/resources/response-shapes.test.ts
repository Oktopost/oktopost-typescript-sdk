import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../src/client.js';
import { createFakeApi } from '../../helpers/fake-api.js';

it('me resolves to the user and the account, without Result', async () => {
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

it.each([
  {
    call: (c: Oktopost) => c.approvals.workflows.get('id'),
    sent: {},
    problem: "GET /workflow/id (status 200) has no 'Id'",
  },
  {
    call: (c: Oktopost) => c.approvals.workflowSteps.get('id'),
    sent: { Id: 'id' },
    problem: "GET /workflow-step/id (status 200) has no 'Created'",
  },
  {
    call: (c: Oktopost) => c.approvals.workflowItemNotes.list('id'),
    sent: { Authors: {} },
    problem: "GET /workflow-item-note (status 200) has no 'Notes'",
  },
  {
    call: (c: Oktopost) => c.approvals.workflowItemNotes.create('id', 'x'),
    sent: { Notes: [] },
    problem: 'POST /workflow-item-note/id (status 200) has no created note',
  },
  {
    call: (c: Oktopost) =>
      c.publishing.calendar.get({ fromDate: '2026-01-01', toDate: '2026-01-02' }),
    sent: { Campaigns: null },
    problem: "POST /calendar (status 200) has no 'Campaigns'",
  },
  {
    call: (c: Oktopost) => c.analytics.dashboards.getReportData('id', {} as never),
    sent: {},
    problem: "GET /dashboard/id/report (status 200) has no 'Data'",
  },
  {
    call: (c: Oktopost) => c.leads.activities.listAll().next(),
    sent: { Items: [{}] },
    problem: "GET /lead-activity (status 200) has no 'Next'",
  },
  {
    call: (c: Oktopost) => c.leads.activities.list(),
    sent: { Items: [{}], Next: '' },
    problem: "GET /lead-activity (status 200) has no usable 'Next'",
  },
  {
    call: (c: Oktopost) => c.publishing.campaigns.listAll().next(),
    sent: { Items: [{}], Total: null },
    problem: "GET /campaign (status 200) has no 'Total'",
  },
  {
    call: (c: Oktopost) => c.publishing.campaigns.listAll().next(),
    sent: { Items: [{}], Total: 'invalid' },
    problem: "GET /campaign (status 200) has no valid 'Total'",
  },

  {
    call: (client: Oktopost) =>
      client.advocacy.advocates.invite({
        boardId: 'BRD000000000001',
        userId: '00A000000000001',
      }),
    sent: {},
    problem: "POST /advocate (status 200) has no 'Users'",
  },
  {
    call: (client: Oktopost) => client.account.teams.listAll().next(),
    sent: { Total: 0 },
    problem: "GET /team (status 200) has no 'Items'",
  },
  {
    call: (client: Oktopost) => client.advocacy.boards.get('BRD000000000001'),
    sent: { Board: null },
    problem: "GET /board/BRD000000000001 (status 200) has no 'Board'",
  },
  {
    call: (client: Oktopost) => client.me(),
    sent: {},
    problem: "GET /me (status 200) has no 'User'",
  },
  {
    call: (client: Oktopost) => client.me(),
    sent: { User: { Id: '00A000000000001', Name: 'Ann Lee' } },
    problem: "GET /me (status 200) has no 'Account'",
  },
])('rejects an answer when the response from $problem', async ({ call, sent, problem }) => {
  const api = createFakeApi([{ Result: true, ...sent }]);

  await expect(call(api.client)).rejects.toMatchObject({
    name: 'OktopostError',
    message: `The response from ${problem}`,
  });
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
