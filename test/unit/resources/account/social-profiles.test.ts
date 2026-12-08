import { describe, it, expect } from 'vitest';
import type { Oktopost } from '../../../../src/client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const ID = '003000000000001';

// QueryCredentials.php:34-44 selects these columns for a list row.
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

// CredentialController::map (CredentialController.php:26-42): CredentialMapper::map
// (CredentialMapper.php:12-26), with the teams the API user sees (OktoRestController.php:334-353).
// IsNativeEnabled is a bool field, which BaseObject::__set stores as 0 or 1 (Credential.php:259,
// BaseObject.php:711-714).
const credential = {
  ...row,
  NetworkAccountId: '2414183',
  Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
};

// CredentialTargetingPresetController::toArray (CredentialTargetingPresetController.php:16-35) of a
// LinkedIn preset, which nulls what it does not target (AudienceTargetingPresetService.php:258-354).
const preset = {
  Id: '0TP000000000001',
  CredentialId: ID,
  AccountId: '001000000000001',
  Name: 'EMEA engineers',
  Gender: null,
  MinAge: 0,
  MaxAge: 0,
  Interests: null,
  Education: 0,
  CompanySize: null,
  Industry: ['4'],
  Function: ['8'],
  Seniority: null,
  Geography: [{ value: 'urn:li:geo:100506914', name: 'Europe' }],
  Language: null,
};

describe('account.socialProfiles at the fetch boundary', () => {
  it('get sends GET /credential/:id and resolves to the Credential', async () => {
    // CredentialController.php:101-106.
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
    // CredentialController.php:44-60,87-99 answers JsonResponse::query().
    const api = createFakeApi([{ Result: true, Items: [row], Total: 1 }]);

    const page = await api.client.account.socialProfiles.list(params);

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}${path}`, body: undefined }]);
    expect(page).toStrictEqual({ Items: [row], Total: 1 });
  });

  it('list asks for IsAdvocateAttached and returns it on each profile', async () => {
    // CredentialController.php:88-99 reads the flag with (bool), so it is sent as 1; with it,
    // QueryCredentials::loadAllData (:90-116) adds IsAdvocateAttached as a boolean to each row.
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
    // A POST to /credential/:id reaches putAction (Zend/Rest/Route.php:209-212,
    // CredentialController.php:108-129), which reads displayName and nativePostsEnabled.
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
    // CredentialController.php:131-145; Credential::setDeleteFlags turns native posts off and
    // marks the profile deleted (Credential.php:144-176).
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
      // CredentialTargetingPresetController.php:52-53 takes any _count from 1 to 100.
      'a page size outside the usual 25, 50 and 100',
      (c: Oktopost) => c.account.socialProfiles.listTargetingPresets(ID, { _count: 10 }),
      '?_count=10',
    ],
  ])(
    'listTargetingPresets with %s sends GET /credential/:id/targeting-presets and resolves to the page',
    async (_, call, query) => {
      // CredentialTargetingPresetController.php:38-68.
      const api = createFakeApi([{ Result: true, Items: [preset], Total: 1 }]);

      const page = await call(api.client);

      expect(api.requests).toMatchObject([
        {
          method: 'GET',
          url: `${API}/credential/${ID}/targeting-presets${query}`,
          body: undefined,
        },
      ]);
      expect(page).toStrictEqual({ Items: [preset], Total: 1 });
    },
  );
});
