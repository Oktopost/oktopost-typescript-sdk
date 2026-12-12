import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { id } from '../../../helpers/id.js';

const API = 'https://api.oktopost.com/v2';
const ID = '025000000000001';

// JsonResponse::success() (library/Oktopost/Web/JsonResponse.php:200-203).
const SUCCESS = { Result: true };

// TeamController::mapOne (TeamController.php:46-54).
function team(index: number, name: string) {
  return {
    Id: id('025', index),
    Created: '2026-01-05 09:00:00',
    Modified: '2026-01-05 09:00:00',
    Name: name,
  };
}

describe('account.teams at the fetch boundary', () => {
  it('get sends GET /team/:id and resolves to the Team', async () => {
    // TeamController.php:87-110.
    const engineering = team(1, 'Engineering');
    const api = createFakeApi([{ Result: true, Team: engineering }]);

    const result = await api.client.account.teams.get(ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/team/${ID}`, body: undefined },
    ]);
    expect(result).toStrictEqual(engineering);
  });

  it('list sends GET /team and resolves to every team with their count', async () => {
    // TeamController.php:78-85.
    const teams = [team(1, 'Engineering'), team(2, 'Marketing')];
    const api = createFakeApi([{ Result: true, Items: teams, Total: 2 }]);

    const page = await api.client.account.teams.list();

    expect(api.requests).toMatchObject([{ method: 'GET', url: `${API}/team`, body: undefined }]);
    expect(page).toStrictEqual({ Items: teams, Total: 2 });
  });

  it('listAll yields every team of the one response, past 100, each once', async () => {
    // TeamController::indexAction answers every accessible team with no paging
    // (TeamController.php:78-85).
    const all = Array.from({ length: 150 }, (_, i) => team(i, `Team ${i}`));
    const api = createFakeApi([{ Result: true, Items: all, Total: 150 }]);

    const items = await Array.fromAsync(api.client.account.teams.listAll());

    expect(items).toStrictEqual(all);
    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([`GET ${API}/team`]);
  });

  it('create posts the name and resolves to the new Team', async () => {
    // TeamController.php:27-44 reads name; :112-120.
    const marketing = team(2, 'Marketing');
    const api = createFakeApi([{ Result: true, Team: marketing }]);

    const result = await api.client.account.teams.create({ name: 'Marketing' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/team`, body: 'name=Marketing' },
    ]);
    expect(result).toStrictEqual(marketing);
  });

  it('update posts the name to /team/:id, which the API routes to putAction', async () => {
    // Zend/Rest/Route.php:209-212; TeamController.php:122-129.
    const renamed = { ...team(1, 'R&D'), Modified: '2026-12-01 10:00:00' };
    const api = createFakeApi([{ Result: true, Team: renamed }]);

    const result = await api.client.account.teams.update(ID, { name: 'R&D' });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/team/${ID}`, body: 'name=R%26D' },
    ]);
    expect(result).toStrictEqual(renamed);
  });

  it('delete sends DELETE /team/:id and resolves to undefined', async () => {
    // TeamController.php:131-142.
    const api = createFakeApi([SUCCESS]);

    const result = await api.client.account.teams.delete(ID);

    expect(api.requests).toMatchObject([
      { method: 'DELETE', url: `${API}/team/${ID}`, body: undefined },
    ]);
    expect(result).toBeUndefined();
  });
});
