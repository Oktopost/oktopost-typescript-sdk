import { describe, it, expect } from 'vitest';
import { click } from '../../../fixtures/analytics/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2/click';

describe('analytics.clicks at the fetch boundary', () => {
  it('list sends the filters, order and paging it is given and resolves to the page', async () => {
    // ClickController::indexAction answers through JsonResponse::query() (ClickController.php:62-76).
    const api = createFakeApi([{ Result: true, Items: [click(1), click(2)], Total: 52 }]);

    const page = await api.client.analytics.clicks.list({
      campaignId: '002000000000001',
      convertsOnly: 1,
      after: '2026-11-01 00:00:00',
      _order: 'convertedDate,0',
      _page: 1,
      _count: 50,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}?campaignId=002000000000001&convertsOnly=1&after=2026-11-01+00%3A00%3A00&_order=convertedDate%2C0&_page=1&_count=50`,
        body: undefined,
      },
    ]);
    expect(page).toStrictEqual({ Items: [click(1), click(2)], Total: 52 });
  });

  it('list sends the message, lead and visitor filters, and nothing when given none', async () => {
    const api = createFakeApi([
      { Result: true, Items: [click(1)], Total: 1 },
      { Result: true, Items: [], Total: 0 },
    ]);

    const filtered = await api.client.analytics.clicks.list({
      messageId: '005000000000001',
      leadId: '00D000000000001',
      visitorId: 'v-8f2c1d',
      before: '2026-12-02 00:00:00',
    });
    const all = await api.client.analytics.clicks.list();

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      `GET ${API}?messageId=005000000000001&leadId=00D000000000001&visitorId=v-8f2c1d&before=2026-12-02+00%3A00%3A00`,
      `GET ${API}`,
    ]);
    expect([filtered, all]).toStrictEqual([
      { Items: [click(1)], Total: 1 },
      { Items: [], Total: 0 },
    ]);
  });
});
