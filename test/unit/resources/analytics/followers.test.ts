import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2/followers';

// FollowersController::getAction answers Data with the profile's Followers, FollowersAdded and
// HistoryDate per day (FollowersController.php:47-91), INT and DATETIME columns of the network's
// ProfileHistory table (analytics/releases/schema/2015/07/SocailAnalytics.sql:247-260).
const history = [
  { Followers: 1000, FollowersAdded: 10, HistoryDate: '2026-11-01 00:00:00' },
  { Followers: 1012, FollowersAdded: 12, HistoryDate: '2026-11-02 00:00:00' },
];

describe('analytics.followers at the fetch boundary', () => {
  it('get sends the date range it is given and resolves to the Data', async () => {
    const api = createFakeApi([{ Result: true, Data: history }]);

    const result = await api.client.analytics.followers.get('003000000000001', {
      fromDate: '2026-11-01',
      toDate: '2026-11-30',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/003000000000001?fromDate=2026-11-01&toDate=2026-11-30`,
        body: undefined,
      },
    ]);
    expect(result).toStrictEqual(history);
  });

  it('get sends no query without a date range, and resolves to the empty Data of a profile of another account', async () => {
    // The API answers Data: [] for a profile of another account (FollowersController.php:57-60).
    const api = createFakeApi([{ Result: true, Data: [] }]);

    const result = await api.client.analytics.followers.get('003000000000002');

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([`GET ${API}/003000000000002`]);
    expect(result).toStrictEqual([]);
  });
});
