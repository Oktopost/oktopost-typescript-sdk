import { describe, it, expect } from 'vitest';
import { dashboardListItem } from '../../../fixtures/analytics/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('analytics.dashboards at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  // DashboardMapper::getApiResponseArray (DashboardMapper.php:96-123) without widgets.
  const dashboard = {
    Id: 'dsh000000000001',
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

  it('list sends the search, visibility, paging and order it is given and keeps TotalUnfiltered', async () => {
    // DashboardController::indexAction answers DashboardQuery::query() (DashboardController.php:24-43,
    // DashboardQuery.php:347-362).
    const api = createFakeApi([
      { Result: true, Items: [dashboardListItem(3)], Total: 3, TotalUnfiltered: 8 },
    ]);

    const page = await api.client.analytics.dashboards.list({
      search: 'Weekly',
      visibility: 'shared',
      _page: 2,
      _count: 1,
      _order: 'name,1',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/dashboard?search=Weekly&visibility=shared&_page=2&_count=1&_order=name%2C1`,
        body: undefined,
      },
    ]);
    expect(page).toStrictEqual({ Items: [dashboardListItem(3)], Total: 3, TotalUnfiltered: 8 });
  });

  it('get resolves to the Dashboard with its widgets as the API sends them', async () => {
    // AbstractWidget::toApiArray drops the account, user, status and visibility fields and sends
    // Metadata decoded (AbstractWidget.php:221-242); a text widget adds Content (TextWidget.php:14-19).
    const textWidget = {
      Id: 'wgt000000000001',
      Created: '2026-11-01 09:00:00',
      Modified: '2026-11-01 09:00:00',
      CreatedBy: '00A000000000001',
      ModifiedBy: '00A000000000001',
      Type: 'text',
      Name: 'Notes',
      Description: '',
      Metadata: '{"showHeadline":"0"}',
      Content: 'Numbers exclude paid posts.',
    };
    const clicksFilter = {
      Metrics: [],
      Dimensions: [],
      Tags: [],
      DateRange: null,
      CustomFields: [],
    };
    const sent = { ...dashboard, Widgets: [textWidget], Filters: { clicks: clicksFilter } };
    const api = createFakeApi([{ Result: true, Dashboard: sent }]);

    const result = await api.client.analytics.dashboards.get(dashboard.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/dashboard/dsh000000000001`, body: undefined },
    ]);
    expect(result).toStrictEqual(sent);
  });

  it('getReportData sends the widget id and the filter as bracketed keys', async () => {
    // DashboardReportController reads filter as an array (DashboardReportController.php:81-92): an empty
    // tags clears the widget's tags, and FilterBuilder reads advocacyCountPerBoard (FilterBuilder.php:16-22).
    const api = createFakeApi([
      { Result: true, Data: [{ Network: 'LinkedIn', Clicks: 12 }], Entities: [] },
    ]);

    const report = await api.client.analytics.dashboards.getReportData(dashboard.Id, {
      id: 'wgt000000000002',
      filter: { advocacyCountPerBoard: 1, tags: '' },
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/dashboard/dsh000000000001/report?id=wgt000000000002&filter%5BadvocacyCountPerBoard%5D=1&filter%5Btags%5D=`,
        body: undefined,
      },
    ]);
    expect(report).toStrictEqual({ Data: [{ Network: 'LinkedIn', Clicks: 12 }], Entities: {} });
  });

  it('get turns the empty filters PHP sends as [] into an empty map, and keeps others', async () => {
    // Filters::flatArray keys each filter by its source and is [] without any (Filters.php:83-93).
    const postFilter = { Metrics: [], Dimensions: [], Tags: [], DateRange: null, CustomFields: [] };
    const api = createFakeApi([
      { Result: true, Dashboard: { ...dashboard, Filters: [] } },
      { Result: true, Dashboard: { ...dashboard, Filters: { post: postFilter } } },
    ]);

    const unfiltered = await api.client.analytics.dashboards.get(dashboard.Id);
    const filtered = await api.client.analytics.dashboards.get(dashboard.Id);

    expect(api.requests[0].url).toBe(`${API}/dashboard/dsh000000000001`);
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

    const byNetwork = await dashboards.getReportData(dashboard.Id, { id: 'wgt000000000001' });
    const byCampaign = await dashboards.getReportData(dashboard.Id, { id: 'wgt000000000002' });
    const kpi = await dashboards.getReportData(dashboard.Id, { id: 'wgt000000000003' });

    expect(api.requests[0].url).toBe(`${API}/dashboard/dsh000000000001/report?id=wgt000000000001`);
    expect(byNetwork).toEqual({ Data: [{ Network: 'LinkedIn', Clicks: 12 }], Entities: {} });
    expect(byCampaign).toEqual({
      Data: [{ CampaignID: '002000000000001', Clicks: 12 }],
      Entities: entities,
      Extended: { Data: [{ Date: '2026-11-01', Clicks: 3 }], Entities: {} },
    });
    expect(kpi).toStrictEqual({ Data: { Clicks: 12 } });
  });
});
