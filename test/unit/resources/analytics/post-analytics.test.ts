import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('analytics.postAnalytics at the fetch boundary', () => {
  it('get reads the Stats of a post', async () => {
    // AnalyticsController answers Stats (AnalyticsController.php:16-43), which FilterPostEngagementData
    // narrows to these six metrics (FilterPostEngagementData.php:17-30).
    const stats = {
      ImpressionsAdded: 1520,
      Conversions: 1,
      LinkClicks: 12,
      Likes: 40,
      Comments: 3,
      Shares: 2,
    };
    const api = createFakeApi([{ Result: true, Stats: stats }]);

    const result = await api.client.analytics.postAnalytics.get('004000000000001');

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: 'https://api.oktopost.com/v2/analytics/004000000000001',
        body: undefined,
      },
    ]);
    expect(result).toStrictEqual(stats);
  });
});
