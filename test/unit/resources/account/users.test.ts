import { describe, it, expect } from 'vitest';
import { userRow } from '../../../fixtures/account/rows.js';
import { createFakeApi, form } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const ID = '00A000000000002';

const SUCCESS = { Result: true };

const createdUser = {
  Id: ID,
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
  it('get sends GET /user/:id and resolves to the User with their teams', async () => {
    const user = {
      ...createdUser,
      LastLogin: '2026-12-05 08:00:00',
      HasBrowserExtension: 1,
      Teams: [{ Id: '025000000000001', Name: 'EMEA' }],
    };
    const api = createFakeApi([{ Result: true, User: user }]);

    const result = await api.client.account.users.get(ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/user/${ID}`, body: undefined },
    ]);
    expect(result).toStrictEqual(user);
  });

  it.each([
    ['no filter', undefined, '/user'],
    [
      'a search, an order and a page',
      { q: 'okto', _order: 'name,1' as const, _count: 50 as const, _page: 0 },
      '/user?q=okto&_order=name%2C1&_count=50&_page=0',
    ],
  ])('list with %s sends its query and resolves to the page', async (_, params, path) => {
    const rows = [userRow(1), userRow(2)];
    const api = createFakeApi([{ Result: true, Items: rows, Total: 2 }]);

    const result = await api.client.account.users.list(params);

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}${path}`, body: undefined }]);
    expect(result).toStrictEqual({ Items: rows, Total: 2 });
  });

  it('create sends the docs example as written', async () => {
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
    expect(user).toStrictEqual(createdUser);
  });

  it('create takes a custom role id and a language, and leaves out password and time zone', async () => {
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

  it('update posts to /user/:id and resolves to the User', async () => {
    const updated = { ...createdUser, FirstName: 'Janet', Name: 'Janet Smith', Language: 'fr' };
    const api = createFakeApi([{ Result: true, User: updated }]);

    const user = await api.client.account.users.update(ID, { firstName: 'Janet', language: 'fr' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/user/${ID}`, body: 'firstName=Janet&language=fr' },
    ]);
    expect(user).toStrictEqual(updated);
  });

  it('delete sends DELETE /user/:id and resolves to undefined', async () => {
    const api = createFakeApi([SUCCESS]);

    const result = await api.client.account.users.delete(ID);

    expect(api.requests).toMatchObject([
      { method: 'DELETE', url: `${API}/user/${ID}`, body: undefined },
    ]);
    expect(result).toBeUndefined();
  });
});
