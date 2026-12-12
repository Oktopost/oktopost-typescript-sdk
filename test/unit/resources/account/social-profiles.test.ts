import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { targetingPreset } from '../../../fixtures/account/rows.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const ID = '003000000000001';

const row = {
  Id: ID,
  Created: '2026-11-01 09:00:00',
  Name: 'Oktopost',
  DisplayName: 'Oktopost',
  Status: 'valid',
  Network: 'LinkedIn',
  ImageLink: 'https://media.example.com/logo.png',
  NetworkUsername: 'oktopost',
  NativePostsEnabled: 0,
};

const credential = {
  ...row,
  NetworkAccountId: '2414183',
  Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
};

describe('account.socialProfiles at the fetch boundary', () => {
  it('get sends GET /credential/:id and resolves to the Credential', async () => {
    const api = createFakeApi([{ Result: true, Credential: credential }]);

    const result = await api.client.account.socialProfiles.get(ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/credential/${ID}`, body: undefined },
    ]);
    expect(result).toStrictEqual(credential);
  });

  it.each([
    ['no filter', undefined, '/credential'],
    [
      'a network, invalid profiles included',
      { network: 'LinkedIn', includeInvalid: 1 as const },
      '/credential?network=LinkedIn&includeInvalid=1',
    ],
  ])('list with %s sends its query and resolves to the page', async (_, params, path) => {
    const api = createFakeApi([{ Result: true, Items: [row], Total: 1 }]);

    const page = await api.client.account.socialProfiles.list(params);

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}${path}`, body: undefined }]);
    expect(page).toStrictEqual({ Items: [row], Total: 1 });
  });

  it('list asks for IsAdvocateAttached and returns it on each profile', async () => {
    const items = [
      { ...row, IsAdvocateAttached: true },
      { ...row, Id: '003000000000002', IsAdvocateAttached: false },
    ];
    const api = createFakeApi([{ Result: true, Items: items, Total: 2 }]);

    const page = await api.client.account.socialProfiles.list({ includeIsAdvocateAttached: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/credential?includeIsAdvocateAttached=1` },
    ]);
    expect(page.Items.map((profile) => profile.IsAdvocateAttached)).toEqual([true, false]);
    expect(page).toStrictEqual({ Items: items, Total: 2 });
  });

  it('update posts the display name to /credential/:id and resolves to the Credential', async () => {
    const updated = { ...credential, DisplayName: 'Oktopost EMEA', NativePostsEnabled: 1 };
    const api = createFakeApi([{ Result: true, Credential: updated }]);

    const result = await api.client.account.socialProfiles.update(ID, {
      displayName: 'Oktopost EMEA',
      nativePostsEnabled: 1,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/credential/${ID}`,
        body: 'displayName=Oktopost+EMEA&nativePostsEnabled=1',
      },
    ]);
    expect(result).toStrictEqual(updated);
  });

  it('delete sends DELETE /credential/:id and resolves to the Credential as the API left it', async () => {
    const deleted = { ...credential, Status: 'deleted', NativePostsEnabled: 0 };
    const api = createFakeApi([{ Result: true, Credential: deleted }]);

    const result = await api.client.account.socialProfiles.delete(ID);

    expect(api.requests).toMatchObject([
      { method: 'DELETE', url: `${API}/credential/${ID}`, body: undefined },
    ]);
    expect(result).toStrictEqual(deleted);
  });

  it.each([
    ['no paging', (c: Oktopost) => c.account.socialProfiles.listTargetingPresets(ID), ''],
    [
      'a page and a page size',
      (c: Oktopost) => c.account.socialProfiles.listTargetingPresets(ID, { _page: 0, _count: 50 }),
      '?_page=0&_count=50',
    ],
    [
      // The API takes any _count from 1 to 100 here.
      'a page size outside the usual 25, 50 and 100',
      (c: Oktopost) => c.account.socialProfiles.listTargetingPresets(ID, { _count: 10 }),
      '?_count=10',
    ],
  ])(
    'listTargetingPresets with %s sends GET /credential/:id/targeting-presets and resolves to the page',
    async (_, call, query) => {
      const api = createFakeApi([{ Result: true, Items: [targetingPreset(1)], Total: 1 }]);

      const page = await call(api.client);

      expect(api.requests).toMatchObject([
        {
          method: 'GET',
          url: `${API}/credential/${ID}/targeting-presets${query}`,
          body: undefined,
        },
      ]);
      expect(page).toStrictEqual({ Items: [targetingPreset(1)], Total: 1 });
    },
  );
});
