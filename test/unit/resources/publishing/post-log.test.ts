import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { failedPostlog, postlog } from '../../../fixtures/publishing/postlogs.js';

const API = 'https://api.oktopost.com/v2';

describe('publishing.postLog', () => {
  it('listByPost reads the sends of the post it names, each mapped as one postlog', async () => {
    // PostlogController.php:53-63 reads postId and answers Postlogs through PostlogMapper::mapAll.
    const api = createFakeApi([{ Result: true, Postlogs: [postlog, failedPostlog] }]);

    const sends = await api.client.publishing.postLog.listByPost('004000000000001');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/postlog?postId=004000000000001`, body: undefined },
    ]);
    expect(sends).toEqual([postlog, failedPostlog]);
  });

  it('get reads the send at its path, and has no stats unless asked', async () => {
    // PostlogController.php:36-51 adds Stats only with stats.
    const api = createFakeApi([{ Result: true, Postlog: failedPostlog }]);

    const result = await api.client.publishing.postLog.get(failedPostlog.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/postlog/007000000000002`, body: undefined },
    ]);
    expect(result).toEqual(failedPostlog);
    expect(result).not.toHaveProperty('Stats');
  });
});

describe('publishing.postLog.get with stats', () => {
  // PostlogController.php:42-48 through the default, cached and reformat decorators
  // (DefaultPostAnalyticsQueryData.php:24-57, CachedPostAnalyticsQuery.php:28-46,
  // ReformatPostAnalyticsQueryFromBI.php:17-26). X has no network-specific metrics, so that group
  // is the empty PHP array (MetricName.php:151-180).
  const tweet = {
    ...postlog,
    Network: 'Twitter',
    RemoteId: '1866000000000000001',
    RemoteUrl: 'https://x.com/oktopost/status/1866000000000000001',
  };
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
      { Result: true, Postlog: tweet, Stats: { ...stats, EngagementsNetworkSpecific: [] } },
    ]);

    const result = await api.client.publishing.postLog.get(tweet.Id, { stats: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/postlog/007000000000001?stats=1`, body: undefined },
    ]);
    expect(result).toEqual({ ...tweet, Stats: { ...stats, EngagementsNetworkSpecific: {} } });
  });

  it('keeps the network-specific metrics of a LinkedIn send', async () => {
    const linkedIn = {
      ...stats,
      EngagementsNetworkSpecific: {
        PostClicksAdded: 9,
        CommentClicks: 1,
        SavedAdded: 2,
        SendsAdded: 0,
      },
      FollowersGainedFromPostAdded: 1,
      ProfileViewsFromPostAdded: 4,
      PremiumLinkClicksFromPostAdded: 0,
    };
    const api = createFakeApi([{ Result: true, Postlog: postlog, Stats: linkedIn }]);

    const result = await api.client.publishing.postLog.get(postlog.Id, { stats: 1 });

    expect(result).toEqual({ ...postlog, Stats: linkedIn });
  });
});
