import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

// QueryConversionTags.php:46-51 selects these columns, and loadData (:86-91) adds the
// conversions of the last 7 days.
const tag = {
  Id: '0CT000000000001',
  Tag: 'signup',
  Value: '10',
  Status: 'active',
  Conversions: 3,
};

describe('account.conversionTags at the fetch boundary', () => {
  it('list sends GET /conversion-tag and resolves to the page JsonResponse::query() answers', async () => {
    // ConversionTagController.php:12-18.
    const api = createFakeApi([{ Result: true, Items: [tag], Total: 1 }]);

    const page = await api.client.account.conversionTags.list();

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/conversion-tag`, body: undefined },
    ]);
    expect(page).toStrictEqual({ Items: [tag], Total: 1 });
  });
});
