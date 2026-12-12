import { BaseResource } from '../../../src/resources/base-resource.js';
import { OktopostError } from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

class TestResource extends BaseResource {
  listAllOf(path: string, pageSize?: number, params?: Record<string, unknown>) {
    return this.autoPaginate<{ Id: string }>(path, params, undefined, pageSize);
  }
}

function rows(count: number, from = 0): Array<{ Id: string }> {
  return Array.from({ length: count }, (_, index) => ({ Id: `row${from + index}` }));
}

describe('autoPaginate at the fetch boundary', () => {
  // CampaignController::indexAction answers through JsonResponse::query()
  // (api/modules/v2/controllers/CampaignController.php:105, library/Oktopost/Web/JsonResponse.php:240-256).
  it('sends the caller params, then _page and the page size it is given as _count, page by page', async () => {
    const api = createFakeApi([
      { Result: true, Items: rows(2), Total: 4 },
      { Result: true, Items: rows(2, 2), Total: 4 },
    ]);
    const resource = new TestResource(api.client.getHttpClient());

    const items = await Array.fromAsync(resource.listAllOf('/campaign', 2, { status: 'active' }));

    expect(items).toEqual(rows(4));
    expect(api.requests.map((r) => `${r.method} ${r.url} ${r.body}`)).toEqual([
      `GET ${API}/campaign?status=active&_page=0&_count=2 undefined`,
      `GET ${API}/campaign?status=active&_page=1&_count=2 undefined`,
    ]);
  });

  it('asks for 100 a page by default and stops after the page that holds Total', async () => {
    const api = createFakeApi([{ Result: true, Items: rows(1), Total: 1 }]);
    const resource = new TestResource(api.client.getHttpClient());

    const items = await Array.fromAsync(resource.listAllOf('/campaign'));

    expect(items).toEqual(rows(1));
    expect(api.requests.map((r) => r.url)).toEqual([`${API}/campaign?_page=0&_count=100`]);
  });

  it('reads one page of an empty list', async () => {
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);
    const resource = new TestResource(api.client.getHttpClient());

    const items = await Array.fromAsync(resource.listAllOf('/campaign'));

    expect(items).toEqual([]);
    expect(api.requests.map((r) => r.url)).toEqual([`${API}/campaign?_page=0&_count=100`]);
  });

  it('stops after the first page when the page has no Total', async () => {
    // WorkflowController::indexAction answers Items without a Total (WorkflowController.php:18-26).
    const api = createFakeApi([{ Result: true, Items: rows(2) }]);
    const resource = new TestResource(api.client.getHttpClient());

    const items = await Array.fromAsync(resource.listAllOf('/workflow'));

    expect(items).toEqual(rows(2));
    expect(api.requests.map((r) => r.url)).toEqual([`${API}/workflow?_page=0&_count=100`]);
  });
});

describe('listAll paging at the fetch boundary', () => {
  // CampaignController::indexAction answers through JsonResponse::query()
  // (api/modules/v2/controllers/CampaignController.php:105, library/Oktopost/Web/JsonResponse.php:240-256).
  const campaignUrl = (page: number) =>
    `https://api.oktopost.com/v2/campaign?_page=${page}&_count=100`;

  it('stops at an empty page even when Total says there are more', async () => {
    // LeadController.php:176-185 leaves out a lead it cannot load, so Total can count more.
    const api = createFakeApi([
      { Result: true, Items: rows(2), Total: 250 },
      { Result: true, Items: [], Total: 250 },
    ]);

    const items = await Array.fromAsync(api.client.leads.leads.listAll());

    expect(items).toEqual(rows(2));
    expect(api.requests.map((r) => r.url)).toEqual([
      `${API}/lead?_page=0&_count=100`,
      `${API}/lead?_page=1&_count=100`,
    ]);
  });

  it('throws an OktopostError naming the request when a page has no Items', async () => {
    // JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203) carries no Items.
    const api = createFakeApi([
      new Response(JSON.stringify({ Result: true }), { headers: { 'X-Trace-ID': 'trace-7' } }),
    ]);

    const error = await Array.fromAsync(api.client.publishing.campaigns.listAll()).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(OktopostError);
    expect(error).toMatchObject({
      message: "The response from GET /campaign (status 200) has no 'Items'",
      statusCode: 200,
      requestId: 'trace-7',
    });
    expect(api.requests.map((r) => r.url)).toEqual([campaignUrl(0)]);
  });

  it.each([
    ['null', null],
    ['an object', { 0: { Id: 'cmp1' } }],
  ])('throws an OktopostError naming the request when Items is %s', async (_case, items) => {
    // A malformed page: DataQuery keeps $items an array (library/Oktopost/Base/DataQuery/DataQuery.php:30).
    const api = createFakeApi([
      new Response(JSON.stringify({ Result: true, Items: items, Total: 250 }), {
        headers: { 'X-Trace-ID': 'trace-8' },
      }),
    ]);

    const error = await Array.fromAsync(api.client.publishing.campaigns.listAll()).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(OktopostError);
    expect(error).toMatchObject({
      message: "The response from GET /campaign (status 200) has no list in 'Items'",
      statusCode: 200,
      requestId: 'trace-8',
    });
    expect(api.requests.map((r) => r.url)).toEqual([campaignUrl(0)]);
  });
});

describe('listAll stops by the items received', () => {
  it('keeps reading when the API serves fewer items per page than asked for', async () => {
    // QueryMedia serves 12 per page for a _count outside its list (library/Oktopost/Helpers/Query/QueryMedia.php:18, 112-115).
    const api = createFakeApi([
      { Result: true, Items: rows(12), Total: 30 },
      { Result: true, Items: rows(12, 12), Total: 30 },
      { Result: true, Items: rows(6, 24), Total: 30 },
    ]);
    const resource = new TestResource(api.client.getHttpClient());

    const items = await Array.fromAsync(resource.listAllOf('/media', 40));

    expect(items).toEqual(rows(30));
    expect(api.requests.map((r) => r.url)).toEqual(
      [0, 1, 2].map((page) => `https://api.oktopost.com/v2/media?_page=${page}&_count=40`),
    );
  });

  it('reads one page from an endpoint that ignores paging and answers everything at once', async () => {
    // TeamController::indexAction reads no paging parameter and answers every team
    // (api/modules/v2/controllers/TeamController.php:78-85, library/Oktopost/Objects/Team.php:395-403).
    const api = createFakeApi([{ Result: true, Items: rows(150), Total: 150 }]);
    const resource = new TestResource(api.client.getHttpClient());

    const items = await Array.fromAsync(resource.listAllOf('/team', 100));

    expect(items).toEqual(rows(150));
    expect(api.requests).toHaveLength(1);
  });

  it.each([
    ['Total', 101],
    ['the Total of the latest page, which fell while it read', 102],
  ])('stops after the page that brings the items received to %s', async (_case, firstTotal) => {
    const api = createFakeApi([
      { Result: true, Items: rows(100), Total: firstTotal },
      { Result: true, Items: rows(1, 100), Total: 101 },
    ]);
    const resource = new TestResource(api.client.getHttpClient());

    const items = await Array.fromAsync(resource.listAllOf('/campaign', 100));

    expect(items).toEqual(rows(101));
    expect(api.requests).toHaveLength(2);
  });
});

class SingleKeyResource extends BaseResource {
  readCampaign() {
    return this.field<{ Campaign: { Id: string } }>('GET', '/campaign/cmp1', 'Campaign');
  }

  readMisspelledKey() {
    // @ts-expect-error field() takes only a key of the body type it is given
    return this.field<{ Campaign: { Id: string } }>('GET', '/campaign/cmp1', 'Campaing');
  }
}

describe('BaseResource field', () => {
  it('resolves to the value of the one key of the body type', async () => {
    const api = createFakeApi([{ Result: true, Campaign: { Id: 'cmp1' } }]);
    const resource = new SingleKeyResource(api.client.getHttpClient());

    const campaign = await resource.readCampaign();

    expect(campaign).toEqual({ Id: 'cmp1' });
    expectTypeOf(campaign).toEqualTypeOf<{ Id: string }>();
  });
});
