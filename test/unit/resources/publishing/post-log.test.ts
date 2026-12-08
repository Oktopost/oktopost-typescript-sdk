import { describe, it, expect } from 'vitest';
import { PostLogResource } from '../../../../src/resources/publishing/post-log.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('PostLogResource', () => {
  it('listByPost calls GET /postlog with postId and returns Postlogs', async () => {
    const http = createMockHttpClient();
    const postLog = new PostLogResource(http);
    const mockPostlogs = [{ Id: 'pl1', PostId: '004001', Status: 'success' }];
    (http.get as any).mockResolvedValue({ Result: true, Postlogs: mockPostlogs });

    const result = await postLog.listByPost('004001');

    expect(http.get).toHaveBeenCalledWith('/postlog', { postId: '004001' });
    expect(result).toEqual(mockPostlogs);
  });

  it('get calls GET /postlog/{id} and returns Postlog', async () => {
    const http = createMockHttpClient();
    const postLog = new PostLogResource(http);
    const mockPostlog = { Id: 'pl1', Status: 'success' };
    (http.get as any).mockResolvedValue({ Result: true, Postlog: mockPostlog });

    const result = await postLog.get('pl1');

    expect(http.get).toHaveBeenCalledWith('/postlog/pl1', undefined);
    expect(result).toEqual(mockPostlog);
  });

});

describe('publishing.postLog.get at the fetch boundary', () => {
  // PostlogMapper.php:26-44.
  const postlog = {
    Id: '0PL000000000001',
    PostId: '004000000000001',
    CampaignId: '002000000000001',
    MessageId: '005000000000001',
    CredentialId: '003000000000001',
    LinkId: '',
    LinkIds: [],
    Created: '2026-12-01 10:00:00',
    Modified: '2026-12-01 10:00:05',
    Status: 'success',
    Network: 'Twitter',
    RemoteId: '1866000000000000001',
    RemoteUrl: 'https://x.com/oktopost/status/1866000000000000001',
    Error: '',
  };
  // PostlogController.php:42-48 through the default, cached and reformat decorators
  // (DefaultPostAnalyticsQueryData.php:24-57, CachedPostAnalyticsQuery.php:28-46,
  // ReformatPostAnalyticsQueryFromBI.php:17-26). X has no network-specific metrics, so that group
  // is the empty PHP array (MetricName.php:151-180).
  const stats = {
    ImpressionsAdded: 1200,
    PlaysAdded: 0,
    Reach: 900,
    Engagement: 41,
    Replies: 3,
    Conversions: 1,
    VideoViews: 0,
    VideoViewers: 0,
    VideoAverageWatchtime: 0,
    LinkClicks: 17,
    EngagementsCommon: { LikesAdded: 15, SharesAdded: 4, CommentsAdded: 2 },
  };

  it('turns the empty network-specific group of an X send into an empty object', async () => {
    const api = createFakeApi([
      { Result: true, Postlog: postlog, Stats: { ...stats, EngagementsNetworkSpecific: [] } },
    ]);

    const result = await api.client.publishing.postLog.get(postlog.Id, { stats: 1 });

    expect(api.requests[0].url).toBe(
      'https://api.oktopost.com/v2/postlog/0PL000000000001?stats=1',
    );
    expect(result).toEqual({ ...postlog, Stats: { ...stats, EngagementsNetworkSpecific: {} } });
  });

  it('keeps the network-specific metrics of a LinkedIn send', async () => {
    const linkedIn = {
      ...stats,
      EngagementsNetworkSpecific: { PostClicksAdded: 9, CommentClicks: 1, SavedAdded: 2, SendsAdded: 0 },
      FollowersGainedFromPostAdded: 1,
      ProfileViewsFromPostAdded: 4,
      PremiumLinkClicksFromPostAdded: 0,
    };
    const api = createFakeApi([
      { Result: true, Postlog: { ...postlog, Network: 'LinkedIn' }, Stats: linkedIn },
    ]);

    const result = await api.client.publishing.postLog.get(postlog.Id, { stats: 1 });

    expect(result.Stats).toEqual(linkedIn);
  });
});
