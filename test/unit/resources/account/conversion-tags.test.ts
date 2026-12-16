import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

const tag = {
  Id: '029000000000001',
  Tag: 'signup',
  Value: '10',
  Status: 'active',
  Conversions: 3,
};

describe('account.conversionTags at the fetch boundary', () => {
  it('list sends GET /conversion-tag and resolves to the page', async () => {
    const api = createFakeApi([{ Result: true, Items: [tag], Total: 1 }]);

    const page = await api.client.account.conversionTags.list();

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/conversion-tag`, body: undefined },
    ]);
    expect(page).toStrictEqual({ Items: [tag], Total: 1 });
  });
});
