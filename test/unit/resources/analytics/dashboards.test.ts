import { describe, it, expect } from 'vitest';
import { DashboardsResource } from '../../../../src/resources/analytics/dashboards.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('DashboardsResource', () => {
  it('list calls GET /dashboard with params and returns envelope with TotalUnfiltered', async () => {
    const http = createMockHttpClient();
    const dashboards = new DashboardsResource(http);
    const mockResponse = {
      Result: true,
      Items: [{ Id: 'a1b2c3d4e5', Name: 'Monthly Overview' }],
      Total: 12,
      TotalUnfiltered: 24,
    };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await dashboards.list({ search: 'monthly', visibility: 'shared', _count: 50 });

    expect(http.get).toHaveBeenCalledWith('/dashboard', {
      search: 'monthly',
      visibility: 'shared',
      _count: 50,
    });
    expect(result).toEqual(mockResponse);
    expect(result.TotalUnfiltered).toBe(24);
  });

  it('listAll yields all items across pages', async () => {
    const http = createMockHttpClient();
    const dashboards = new DashboardsResource(http);
    (http.get as any)
      .mockResolvedValueOnce({
        Result: true,
        Items: Array.from({ length: 100 }, (_, i) => ({ Id: `d${i}` })),
        Total: 150,
      })
      .mockResolvedValueOnce({
        Result: true,
        Items: Array.from({ length: 50 }, (_, i) => ({ Id: `d${100 + i}` })),
        Total: 150,
      });

    const items = [];
    for await (const item of dashboards.listAll({ visibility: 'shared' })) {
      items.push(item);
    }

    expect(items).toHaveLength(150);
    expect(http.get).toHaveBeenCalledTimes(2);
    expect((http.get as any).mock.calls[0][1]).toEqual(
      expect.objectContaining({ _count: 100 }),
    );
  });

  it('get calls GET /dashboard/:id and unwraps Dashboard', async () => {
    const http = createMockHttpClient();
    const dashboards = new DashboardsResource(http);
    const dashboard = {
      Id: 'a1b2c3d4e5',
      Name: 'Monthly Overview',
      Visibility: 'shared',
      Widgets: [{ Id: 'w1x2y3z4', Type: 'report', Name: 'Post Engagement' }],
    };
    (http.get as any).mockResolvedValue({ Result: true, Dashboard: dashboard });

    const result = await dashboards.get('a1b2c3d4e5');

    expect(http.get).toHaveBeenCalledWith('/dashboard/a1b2c3d4e5');
    expect(result).toEqual(dashboard);
  });

  it('getReportData calls GET /dashboard/:id/report with widget id query', async () => {
    const http = createMockHttpClient();
    const dashboards = new DashboardsResource(http);
    const mockResponse = {
      Result: true,
      Data: [{ Network: 'LinkedIn', Impressions: 15200 }],
      Entities: {},
    };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await dashboards.getReportData('a1b2c3d4e5', { id: 'w1x2y3z4' });

    expect(http.get).toHaveBeenCalledWith('/dashboard/a1b2c3d4e5/report', { id: 'w1x2y3z4' });
    expect(result).toEqual(mockResponse);
  });

  it('getReportData passes optional filter param', async () => {
    const http = createMockHttpClient();
    const dashboards = new DashboardsResource(http);
    (http.get as any).mockResolvedValue({ Result: true, Data: [], Entities: {} });

    await dashboards.getReportData('a1b2c3d4e5', {
      id: 'w1x2y3z4',
      filter: { network: 'LinkedIn' },
    });

    expect(http.get).toHaveBeenCalledWith('/dashboard/a1b2c3d4e5/report', {
      id: 'w1x2y3z4',
      filter: { network: 'LinkedIn' },
    });
  });
});

describe('analytics.dashboards at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  // DashboardMapper::getApiResponseArray (DashboardMapper.php:96-123) without widgets.
  const dashboard = {
    Id: '0DB000000000001',
    Created: '2026-11-01 09:00:00',
    Modified: '2026-11-02 09:00:00',
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    Name: 'Weekly',
    Description: '',
    Visibility: 'shared',
    DatePeriod: { Type: 'last_30_days', From: null, To: null },
    IsFavorite: false,
    Widgets: [],
  };

  it('get turns the empty filters PHP sends as [] into an empty map, and keeps others', async () => {
    // Filters::flatArray keys each filter by its source and is [] without any (Filters.php:83-93).
    const postFilter = { Metrics: [], Dimensions: [], Tags: [], DateRange: null, CustomFields: [] };
    const api = createFakeApi([
      { Result: true, Dashboard: { ...dashboard, Filters: [] } },
      { Result: true, Dashboard: { ...dashboard, Filters: { post: postFilter } } },
    ]);

    const unfiltered = await api.client.analytics.dashboards.get(dashboard.Id);
    const filtered = await api.client.analytics.dashboards.get(dashboard.Id);

    expect(api.requests[0].url).toBe(`${API}/dashboard/0DB000000000001`);
    expect(unfiltered).toEqual({ ...dashboard, Filters: {} });
    expect(filtered).toEqual({ ...dashboard, Filters: { post: postFilter } });
  });

  it('getReportData turns entities PHP sends as [] into an empty map, in the extended view too', async () => {
    // EntitiesProcessor starts from [] and adds a map per column that names an entity
    // (EntitiesProcessor.php:699); a KPI widget sends no Entities (Formatter.php:281-315).
    const entities = { CampaignID: { '002000000000001': { Name: 'Product launch' } } };
    const api = createFakeApi([
      { Result: true, Data: [{ Network: 'LinkedIn', Clicks: 12 }], Entities: [] },
      {
        Result: true,
        Data: [{ CampaignID: '002000000000001', Clicks: 12 }],
        Entities: entities,
        Extended: { Data: [{ Date: '2026-11-01', Clicks: 3 }], Entities: [] },
      },
      { Result: true, Data: { Clicks: 12 } },
    ]);
    const { dashboards } = api.client.analytics;

    const byNetwork = await dashboards.getReportData(dashboard.Id, { id: '0WG000000000001' });
    const byCampaign = await dashboards.getReportData(dashboard.Id, { id: '0WG000000000002' });
    const kpi = await dashboards.getReportData(dashboard.Id, { id: '0WG000000000003' });

    expect(api.requests[0].url).toBe(`${API}/dashboard/0DB000000000001/report?id=0WG000000000001`);
    expect(byNetwork).toEqual({ Result: true, Data: [{ Network: 'LinkedIn', Clicks: 12 }], Entities: {} });
    expect(byCampaign).toEqual({
      Result: true,
      Data: [{ CampaignID: '002000000000001', Clicks: 12 }],
      Entities: entities,
      Extended: { Data: [{ Date: '2026-11-01', Clicks: 3 }], Entities: {} },
    });
    expect(kpi).toStrictEqual({ Result: true, Data: { Clicks: 12 } });
  });
});
