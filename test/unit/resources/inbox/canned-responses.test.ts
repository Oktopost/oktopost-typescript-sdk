import { describe, it, expect } from 'vitest';
import { cannedResponse } from '../../../fixtures/inbox/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2/canned-response';

describe('inbox.cannedResponses at the fetch boundary', () => {
  it('list sends the search, paging and order it is given and resolves to the page', async () => {
    // CannedResponseController::indexAction answers CannedResponseQuery::query(), Total and Items
    // (CannedResponseController.php:47-59, CannedResponseQuery.php:189-197).
    const api = createFakeApi([{ Result: true, Total: 3, Items: [cannedResponse(3)] }]);

    const page = await api.client.inbox.cannedResponses.list({
      q: 'Welcome',
      _page: 2,
      _count: 1,
      _order: 'updated,1',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}?q=Welcome&_page=2&_count=1&_order=updated%2C1`,
        body: undefined,
      },
    ]);
    expect(page).toStrictEqual({ Items: [cannedResponse(3)], Total: 3 });
  });

  it('get resolves to the CannedResponse, with the author of its last edit', async () => {
    // CannedResponseController::getAction (CannedResponseController.php:28-45).
    const edited = {
      ...cannedResponse(1),
      Modified: '2026-12-01 10:00:00',
      EditDate: '2026-12-01 10:00:00',
      ModifiedBy: { Id: '00A000000000002', Name: 'Jane Roe', Email: 'jane@example.com' },
    };
    const api = createFakeApi([{ Result: true, CannedResponse: edited }]);

    const result = await api.client.inbox.cannedResponses.get('cnr000000000001');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/cnr000000000001`, body: undefined },
    ]);
    expect(result).toStrictEqual(edited);
  });

  it('create posts the name, content and visibility and resolves to the CannedResponse', async () => {
    // CannedResponseController::postAction reads name, content and visibility and answers the
    // saved row (CannedResponseController.php:61-88).
    const created = {
      ...cannedResponse(2),
      Name: 'Pricing inquiry',
      Content: 'Thanks for your interest & questions!',
      Visibility: 'private',
    };
    const api = createFakeApi([{ Result: true, CannedResponse: created }]);

    const result = await api.client.inbox.cannedResponses.create({
      name: 'Pricing inquiry',
      content: 'Thanks for your interest & questions!',
      visibility: 'private',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: API,
        body: 'name=Pricing+inquiry&content=Thanks+for+your+interest+%26+questions%21&visibility=private',
      },
    ]);
    expect(result).toStrictEqual(created);
  });
});
