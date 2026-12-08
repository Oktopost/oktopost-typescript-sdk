import { BaseResource } from '../../../src/resources/base-resource.js';
import { createMockHttpClient } from '../../helpers/mock-http-client.js';
import { collectAll } from '../../../src/pagination/paginator.js';
import { OktopostError } from '../../../src/http/errors.js';
import { createFakeApi } from '../../helpers/fake-api.js';

class TestResource extends BaseResource {
  listAll(params?: Record<string, unknown>) {
    return this.autoPaginate<{ Id: string }>('/test', params);
  }

  listAllCustomSize(params?: Record<string, unknown>) {
    return this.autoPaginate<{ Id: string }>('/test', params, undefined, 2);
  }
}

describe('BaseResource autoPaginate', () => {
  it('fetches multiple pages and yields all items', async () => {
    const httpClient = createMockHttpClient();
    const resource = new TestResource(httpClient);

    vi.mocked(httpClient.get)
      .mockResolvedValueOnce({
        Result: true,
        Items: [{ Id: '1' }, { Id: '2' }],
        Total: 4,
      })
      .mockResolvedValueOnce({
        Result: true,
        Items: [{ Id: '3' }, { Id: '4' }],
        Total: 4,
      });

    const items = await collectAll(resource.listAllCustomSize());
    expect(items).toEqual([{ Id: '1' }, { Id: '2' }, { Id: '3' }, { Id: '4' }]);
    expect(httpClient.get).toHaveBeenCalledTimes(2);
    expect(httpClient.get).toHaveBeenCalledWith('/test', { _page: 0, _count: 2 });
    expect(httpClient.get).toHaveBeenCalledWith('/test', { _page: 1, _count: 2 });
  });

  it('handles single page', async () => {
    const httpClient = createMockHttpClient();
    const resource = new TestResource(httpClient);

    vi.mocked(httpClient.get).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: '1' }],
      Total: 1,
    });

    const items = await collectAll(resource.listAll());
    expect(items).toEqual([{ Id: '1' }]);
    expect(httpClient.get).toHaveBeenCalledTimes(1);
  });

  it('handles empty response', async () => {
    const httpClient = createMockHttpClient();
    const resource = new TestResource(httpClient);

    vi.mocked(httpClient.get).mockResolvedValueOnce({
      Result: true,
      Items: [],
      Total: 0,
    });

    const items = await collectAll(resource.listAll());
    expect(items).toEqual([]);
    expect(httpClient.get).toHaveBeenCalledTimes(1);
  });

  it('passes additional params alongside pagination params', async () => {
    const httpClient = createMockHttpClient();
    const resource = new TestResource(httpClient);

    vi.mocked(httpClient.get).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: '1' }],
      Total: 1,
    });

    await collectAll(resource.listAll({ status: 'active' }));
    expect(httpClient.get).toHaveBeenCalledWith('/test', {
      status: 'active',
      _page: 0,
      _count: 100,
    });
  });

  it('stops when Total is undefined', async () => {
    const httpClient = createMockHttpClient();
    const resource = new TestResource(httpClient);

    vi.mocked(httpClient.get).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: '1' }],
    });

    const items = await collectAll(resource.listAll());
    expect(items).toEqual([{ Id: '1' }]);
    expect(httpClient.get).toHaveBeenCalledTimes(1);
  });
});

describe('listAll paging at the fetch boundary', () => {
  // CampaignController::indexAction answers through JsonResponse::query()
  // (api/modules/v2/controllers/CampaignController.php:105, library/Oktopost/Web/JsonResponse.php:240-256).
  const campaignUrl = (page: number) =>
    `https://api.oktopost.com/v2/campaign?_page=${page}&_count=100`;

  it('stops at an empty page even when Total says there are more', async () => {
    const api = createFakeApi([
      { Result: true, Items: [{ Id: 'cmp1' }, { Id: 'cmp2' }], Total: 250 },
      { Result: true, Items: [], Total: 250 },
    ]);

    const items = await collectAll(api.client.publishing.campaigns.listAll());

    expect(items).toEqual([{ Id: 'cmp1' }, { Id: 'cmp2' }]);
    expect(api.requests.map((r) => r.url)).toEqual([campaignUrl(0), campaignUrl(1)]);
  });

  it('throws an OktopostError naming the request when a page has no Items', async () => {
    // JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203) carries no Items.
    const api = createFakeApi([
      new Response(JSON.stringify({ Result: true }), { headers: { 'X-Trace-ID': 'trace-7' } }),
    ]);

    const error = await collectAll(api.client.publishing.campaigns.listAll()).catch(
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

    const error = await collectAll(api.client.publishing.campaigns.listAll()).catch(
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
