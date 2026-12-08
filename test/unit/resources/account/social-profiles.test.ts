import { describe, it, expect } from 'vitest';
import { SocialProfilesResource } from '../../../../src/resources/account/social-profiles.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('SocialProfilesResource', () => {
  it('get calls GET /credential/{id}', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    const mockProfile = { Id: 'cred1', Name: 'My LinkedIn' };
    (http.get as any).mockResolvedValue({ Result: true, Credential: mockProfile });

    const result = await profiles.get('cred1');

    expect(http.get).toHaveBeenCalledWith('/credential/cred1');
    expect(result).toEqual(mockProfile);
  });

  it('list calls GET /credential with params', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'cred1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const params = { network: 'LinkedIn', includeInvalid: 1 as const };
    const result = await profiles.list(params);

    expect(http.get).toHaveBeenCalledWith('/credential', params);
    expect(result).toEqual({ Items: [{ Id: 'cred1' }], Total: 1 });
  });

  it('list calls GET /credential without params', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    const mockResponse = { Result: true, Items: [], Total: 0 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await profiles.list();

    expect(http.get).toHaveBeenCalledWith('/credential', undefined);
    expect(result).toEqual({ Items: [], Total: 0 });
  });

  it('update calls POST /credential/{id}', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    const mockProfile = { Id: 'cred1', DisplayName: 'Updated' };
    (http.post as any).mockResolvedValue({ Result: true, Credential: mockProfile });

    const result = await profiles.update('cred1', { displayName: 'Updated' });

    expect(http.post).toHaveBeenCalledWith('/credential/cred1', { displayName: 'Updated' });
    expect(result).toEqual(mockProfile);
  });

  it('delete calls DELETE /credential/{id} and returns the Credential', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    const deleted = { Id: 'cred1', Status: 'deleted' };
    (http.delete as any).mockResolvedValue({ Result: true, Credential: deleted });

    const result = await profiles.delete('cred1');

    expect(http.delete).toHaveBeenCalledWith('/credential/cred1');
    expect(result).toEqual(deleted);
  });

  it('listTargetingPresets calls GET /credential/{id}/targeting-presets without params', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    const mockResponse = { Result: true, Items: [{ Id: '0tp000000000001' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await profiles.listTargetingPresets('cred1');

    expect(http.get).toHaveBeenCalledWith('/credential/cred1/targeting-presets', undefined);
    expect(result).toEqual({ Items: [{ Id: '0tp000000000001' }], Total: 1 });
  });

  it('listTargetingPresets calls GET /credential/{id}/targeting-presets with params', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    const mockResponse = { Result: true, Items: [], Total: 0 };
    (http.get as any).mockResolvedValue(mockResponse);

    const params = { _page: 0, _count: 50 };
    const result = await profiles.listTargetingPresets('cred1', params);

    expect(http.get).toHaveBeenCalledWith('/credential/cred1/targeting-presets', params);
    expect(result).toEqual({ Items: [], Total: 0 });
  });

  it('listTargetingPresets accepts an arbitrary _count in the 1-100 range', async () => {
    const http = createMockHttpClient();
    const profiles = new SocialProfilesResource(http);
    (http.get as any).mockResolvedValue({ Result: true, Items: [], Total: 0 });

    const params = { _count: 10 };
    await profiles.listTargetingPresets('cred1', params);

    expect(http.get).toHaveBeenCalledWith('/credential/cred1/targeting-presets', params);
  });
});

describe('account.socialProfiles at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  // QueryCredentials.php:34-44 selects the list columns; with includeIsAdvocateAttached,
  // loadAllData (:91-116) adds IsAdvocateAttached as a boolean to each row.
  const row = {
    Id: '003000000000001',
    Created: '2026-11-01 09:00:00',
    Name: 'Oktopost',
    DisplayName: 'Oktopost',
    Status: 'valid',
    Network: 'LinkedIn',
    ImageLink: 'https://media.example.com/logo.png',
    NetworkUsername: 'oktopost',
    NativePostsEnabled: 0,
  };

  it('list asks for IsAdvocateAttached and returns it on each profile', async () => {
    // CredentialController.php:88-99 reads the flag with (bool), so it is sent as 1.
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
    expect(page).toEqual({ Items: items, Total: 2 });
  });
});
