import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';
const USER_ID = '00A000000000001';

// JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203).
const SUCCESS = { Result: true };

describe('account.teamEntities at the fetch boundary', () => {
  it('list sends GET /team-entity/:id and resolves to the teams in Items', async () => {
    // TeamEntityController.php:118-140 answers Items alone, each team as Id, Created, Modified
    // and Name.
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
    // A POST to /team-entity/:id reaches putAction (Zend/Rest/Route.php:209-212,
    // TeamEntityController.php:101-115,142-153), which splits teamIds on commas.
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
    // TeamEntityController.php:155-166 reads teamIds from the request parameters; the API reads
    // no DELETE body.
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
