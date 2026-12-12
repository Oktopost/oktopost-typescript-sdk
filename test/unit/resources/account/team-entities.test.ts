import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const USER_ID = '00A000000000001';

const SUCCESS = { Result: true };

describe('account.teamEntities at the fetch boundary', () => {
  it('list sends GET /team-entity/:id and resolves to the teams in Items', async () => {
    const teams = [
      {
        Id: '025000000000001',
        Created: '2026-01-05 09:00:00',
        Modified: '2026-01-05 09:00:00',
        Name: 'EMEA',
      },
      {
        Id: '025000000000002',
        Created: '2026-02-05 09:00:00',
        Modified: '2026-03-05 09:00:00',
        Name: 'Americas',
      },
    ];
    const api = createFakeApi([{ Result: true, Items: teams }]);

    const result = await api.client.account.teamEntities.list(USER_ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/team-entity/${USER_ID}`, body: undefined },
    ]);
    expect(result).toStrictEqual(teams);
  });

  it('create posts teamIds to /team-entity/:id and resolves to undefined', async () => {
    const api = createFakeApi([SUCCESS]);

    const result = await api.client.account.teamEntities.create(USER_ID, {
      teamIds: '025000000000001,025000000000002',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/team-entity/${USER_ID}`,
        body: 'teamIds=025000000000001%2C025000000000002',
      },
    ]);
    expect(result).toBeUndefined();
  });

  it('delete sends teamIds in the query of DELETE /team-entity/:id and resolves to undefined', async () => {
    // The API reads no DELETE body.
    const api = createFakeApi([SUCCESS]);

    const result = await api.client.account.teamEntities.delete(USER_ID, {
      teamIds: '025000000000001,025000000000002',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'DELETE',
        url: `${API}/team-entity/${USER_ID}?teamIds=025000000000001%2C025000000000002`,
        body: undefined,
      },
    ]);
    expect(result).toBeUndefined();
  });
});
