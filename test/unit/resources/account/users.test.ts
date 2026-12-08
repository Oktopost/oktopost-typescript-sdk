import { describe, it, expect } from 'vitest';
import { UsersResource } from '../../../../src/resources/account/users.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('UsersResource', () => {
  it('get calls GET /user/{id}', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    const mockUser = { Id: '00A001', Name: 'Test User' };
    (http.get as any).mockResolvedValue({ Result: true, User: mockUser });

    const result = await users.get('00A001');

    expect(http.get).toHaveBeenCalledWith('/user/00A001');
    expect(result).toEqual(mockUser);
  });

  it('list calls GET /user without params', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    const mockResponse = { Result: true, Items: [{ Id: '00A001' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await users.list();

    expect(http.get).toHaveBeenCalledWith('/user', undefined);
    expect(result).toEqual({ Items: [{ Id: '00A001' }], Total: 1 });
  });

  it('list calls GET /user with params', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    const mockResponse = { Result: true, Items: [{ Id: '00A001' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const params = { q: 'okto', _order: 'name,1' as const, _count: 50 as const, _page: 0 };
    const result = await users.list(params);

    expect(http.get).toHaveBeenCalledWith('/user', params);
    expect(result).toEqual({ Items: [{ Id: '00A001' }], Total: 1 });
  });

  it('listAll yields all items across pages', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    const page0Items = Array.from({ length: 100 }, (_, i) => ({ Id: `${i}` }));
    const page1Items = [{ Id: '100' }, { Id: '101' }];
    (http.get as any)
      .mockResolvedValueOnce({ Result: true, Items: page0Items, Total: 102 })
      .mockResolvedValueOnce({ Result: true, Items: page1Items, Total: 102 });

    const items = [];
    for await (const item of users.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(102);
    expect(http.get).toHaveBeenCalledTimes(2);
  });

  it('listAll threads params into pagination', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    (http.get as any).mockResolvedValue({ Result: true, Items: [{ Id: '00A001' }], Total: 1 });

    const items = [];
    for await (const item of users.listAll({ q: 'okto', _order: 'name,1' })) {
      items.push(item);
    }

    expect(items).toHaveLength(1);
    expect(http.get).toHaveBeenCalledWith('/user', {
      q: 'okto',
      _order: 'name,1',
      _page: 0,
      _count: 100,
    });
  });

  it('create calls POST /user with params', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    const mockUser = { Id: '00A002', Name: 'New User' };
    (http.post as any).mockResolvedValue({ Result: true, User: mockUser });

    const params = {
      firstName: 'New',
      lastName: 'User',
      email: 'new@test.com',
      password: 'pass123',
      role: 'admin' as const,
      timezone: 'America/New_York',
    };
    const result = await users.create(params);

    expect(http.post).toHaveBeenCalledWith('/user', params);
    expect(result).toEqual(mockUser);
  });

  it('update calls POST /user/{id} with params', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    const mockUser = { Id: '00A001', FirstName: 'Updated' };
    (http.post as any).mockResolvedValue({ Result: true, User: mockUser });

    const params = { firstName: 'Updated' };
    const result = await users.update('00A001', params);

    expect(http.post).toHaveBeenCalledWith('/user/00A001', params);
    expect(result).toEqual(mockUser);
  });

  it('delete calls DELETE /user/{id}', async () => {
    const http = createMockHttpClient();
    const users = new UsersResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await users.delete('00A001');

    expect(http.delete).toHaveBeenCalledWith('/user/00A001');
    expect(result).toBeUndefined();
  });
});

const API = 'https://api.oktopost.com/v2';

function form(body: string | undefined): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(body));
}

// UserController.php:139 answers with getData($user): User::getData (User.php:194-218) with
// Timezone and Language (UserController.php:69-78).
const createdUser = {
  Id: '00A000000000002',
  Created: '2026-12-01 09:00:00',
  Modified: '2026-12-01 09:00:00',
  Status: 'active',
  Name: 'Jane Smith',
  FirstName: 'Jane',
  LastName: 'Smith',
  Email: 'jane.smith@example.com',
  Gender: null,
  PictureUrl: '',
  LastLogin: '',
  LastBoardLogin: '',
  HasBrowserExtension: '',
  LinkedInId: '',
  LinkedInName: '',
  LinkedInImageUrl: '',
  TwitterId: '',
  TwitterName: '',
  TwitterImageUrl: '',
  FacebookId: '',
  FacebookName: '',
  FacebookImageUrl: '',
  PrimaryAccountId: null,
  Timezone: 'America/New_York',
  Language: 'en',
};

describe('account.users at the fetch boundary', () => {
  it('create sends the docs example as written', async () => {
    // UserController.php:33-39 (names, email, password), 20-31 (role), 55-66 (timezone).
    const api = createFakeApi([{ Result: true, User: createdUser }]);

    const user = await api.client.account.users.create({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      password: '123456',
      role: 'admin',
      timezone: 'America/New_York',
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/user` }]);
    expect(form(api.requests[0].body)).toEqual({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      password: '123456',
      role: 'admin',
      timezone: 'America/New_York',
    });
    expect(user).toEqual(createdUser);
  });

  it('create takes a custom role id and a language, and leaves out password and time zone', async () => {
    // UserController.php:38 and User.php:815-818 give a user sent without a password a random
    // one; :20-22 reads a role id (Id020.php: a built-in role or a 020 id); :41-53 the language.
    const api = createFakeApi([{ Result: true, User: { ...createdUser, Language: 'de' } }]);

    const user = await api.client.account.users.create({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      role: '020000000000001',
      language: 'de',
    });

    expect(form(api.requests[0].body)).toEqual({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      role: '020000000000001',
      language: 'de',
    });
    expect(user.Language).toBe('de');
  });

  it('update sends the language', async () => {
    // UserController.php:142-170 reads the same fields as create, without the role.
    const api = createFakeApi([{ Result: true, User: { ...createdUser, Language: 'fr' } }]);

    const user = await api.client.account.users.update('00A000000000002', { language: 'fr' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/user/00A000000000002`, body: 'language=fr' },
    ]);
    expect(user.Language).toBe('fr');
  });
});
