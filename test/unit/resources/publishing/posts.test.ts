import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { mediaItem } from '../../../fixtures/media/media.js';
import { campaignRow } from '../../../fixtures/publishing/campaigns.js';
import { failedPostlog, postlog } from '../../../fixtures/publishing/postlogs.js';
import { postColumns, postData, postRow, profiles } from '../../../fixtures/publishing/posts.js';

const API = 'https://api.oktopost.com/v2';

describe('publishing.posts.get', () => {
  it('reads the post at its path, and splits the ids Post::getData joins with a pipe', async () => {
    // PostController.php:749-773 answers Post from getPostData (:431-446), Post::getData
    // (Post.php:560-566), with no Postlogs or Stats unless asked.
    const api = createFakeApi([{ Result: true, Post: postData }]);

    const post = await api.client.publishing.posts.get(postColumns.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/post/004000000000001`, body: undefined },
    ]);
    expect(post).toEqual({ ...postData, Credentials: profiles });
  });

  it('sends postlogs and stats, and keeps the sends and the stats', async () => {
    // PostController.php:755-770: Postlogs through PostlogMapper and Stats filtered to six keys.
    const stats = {
      LinkClicks: 4,
      Conversions: 0,
      Comments: 1,
      Likes: 7,
      Shares: 0,
      ImpressionsAdded: 310,
    };
    const postlogs = [postlog, failedPostlog];
    const api = createFakeApi([{ Result: true, Post: postData, Postlogs: postlogs, Stats: stats }]);

    const post = await api.client.publishing.posts.get(postColumns.Id, { postlogs: 1, stats: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/post/004000000000001?postlogs=1&stats=1`, body: undefined },
    ]);
    expect(post).toEqual({ ...postData, Credentials: profiles, Postlogs: postlogs, Stats: stats });
  });

  it('keeps the playlists of a YouTube post, which every answer but GET /post sends as a list', async () => {
    // Post.php:565 sends getPlaylists() (:1459-1467).
    const video = {
      ...postData,
      Network: 'Youtube',
      Playlists: ['PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf'],
    };
    const api = createFakeApi([{ Result: true, Post: video }]);

    const post = await api.client.publishing.posts.get(postColumns.Id);

    expect(post).toEqual({ ...video, Credentials: profiles });
  });

  it('gives a post without profiles an empty list', async () => {
    // Post.php:564 implodes no credentials into ''.
    const api = createFakeApi([{ Result: true, Post: { ...postData, Credentials: '' } }]);

    const post = await api.client.publishing.posts.get(postColumns.Id);

    expect(post.Credentials).toEqual([]);
  });
});

describe('publishing.posts.list', () => {
  it('sends every filter, the paging and the order', async () => {
    // PostController.php:451-477 reads createdBy, messageId, campaignId, status and source, :785-795
    // before and after, and getDefaultQueryParams _order, _page and _count.
    const api = createFakeApi([{ Result: true, Items: [postRow], Total: 26 }]);

    const page = await api.client.publishing.posts.list({
      campaignId: postColumns.CampaignId,
      messageId: postColumns.MessageId,
      createdBy: postColumns.CreatedBy,
      status: 'complete',
      source: 'API',
      after: '2026-12-01 00:00:00',
      before: '2026-12-31 00:00:00',
      _order: 'startDateTime,0',
      _page: 1,
      _count: 25,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url:
          `${API}/post?campaignId=002000000000001&messageId=005000000000001&createdBy=00A000000000001` +
          '&status=complete&source=API&after=2026-12-01+00%3A00%3A00&before=2026-12-31+00%3A00%3A00' +
          '&_order=startDateTime%2C0&_page=1&_count=25',
        body: undefined,
      },
    ]);
    expect(page).toEqual({ Items: [{ ...postRow, Credentials: profiles }], Total: 26 });
  });

  it('splits the profile ids GET /post joins with a comma', async () => {
    // QueryPosts.php:41-44 selects p.* with GROUP_CONCAT(pc.CredentialId separator ",").
    const api = createFakeApi([{ Result: true, Items: [postRow], Total: 1 }]);

    const page = await api.client.publishing.posts.list({ campaignId: postColumns.CampaignId });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/post?campaignId=002000000000001`, body: undefined },
    ]);
    expect(page).toEqual({ Items: [{ ...postColumns, Credentials: profiles }], Total: 1 });
  });

  it('listAll splits them too', async () => {
    const api = createFakeApi([{ Result: true, Items: [postRow], Total: 1 }]);

    const posts = await Array.fromAsync(
      api.client.publishing.posts.listAll({ campaignId: postColumns.CampaignId }),
    );

    expect(posts).toEqual([{ ...postColumns, Credentials: profiles }]);
  });

  it('names the request when a successful answer has no list of posts', async () => {
    const api = createFakeApi([{ Result: true }]);

    await expect(api.client.publishing.posts.list()).rejects.toThrow(
      "The response from GET /post (status 200) has no 'Items'",
    );
  });

  it('sends the with flags as the docs write them, and reads the embedded objects', async () => {
    // PostController.php:789-806 reads the flags with getBoolean and embeds Postlogs
    // (PostlogMapper), the campaign of QueryCampaignIndex (:118-132, PostsSent :85-86, Tags as names
    // :71-80) and the message of Api\QueryMessageAssets (m.*, AltTexts as stored JSON, Tags :34-47).
    // QueryPosts selects p.*, so Playlists is the stored JSON text (Post.php:1459-1467 parses it
    // only for the other answers).
    const campaign = { ...campaignRow, Tags: ['Launch'] };
    const message = {
      Id: postColumns.MessageId,
      Created: '2026-12-01 09:00:00',
      Modified: '2026-12-01 09:00:00',
      Status: 'default',
      AccountId: postColumns.AccountId,
      CreatedBy: postColumns.CreatedBy,
      ModifiedBy: postColumns.CreatedBy,
      CampaignId: postColumns.CampaignId,
      Network: 'Youtube',
      Subject: 'Launch video',
      Message: 'Our new report is out',
      Md5: '336d5ebc5436534e61d16e63ddfca327',
      ImageUrl: '',
      Description: '',
      LinkTitle: '',
      LinkUrl: '-',
      Url: '',
      Clicks: 0,
      ChildClicks: 0,
      BoardClicks: 0,
      Converts: 0,
      ChildConverts: 0,
      BoardConverts: 0,
      ChildrenCount: 0,
      Picture: '',
      IsBoardMessage: 0,
      IsAppMessage: 0,
      Type: 'video',
      VideoTitle: 'Launch',
      VideoPreview: null,
      PreviewFrame: null,
      VideoSubtitle: null,
      LatestScheduleDate: null,
      AverageEngagement: null,
      Shares: null,
      Language: null,
      IsFeatured: 0,
      FeaturedAt: '0000-00-00 00:00:00',
      Tags: ['Video'],
    };
    const send = {
      ...postlog,
      CredentialId: profiles[0],
      Network: 'Youtube',
      RemoteId: 'dQw4w9WgXcQ',
    };
    const withAll = {
      ...postColumns,
      Network: 'Youtube',
      Credentials: profiles[0],
      Playlists: '["PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf"]',
      Postlogs: [send],
      Campaign: campaign,
      Message: { ...message, AltTexts: '["A chart"]' },
    };
    // A post of a campaign past the 15 the API attaches, and of a message past the 25, has neither.
    const beyondTheCap = {
      ...postColumns,
      Id: '004000000000002',
      CampaignId: '002000000000016',
      MessageId: '005000000000026',
      Credentials: profiles[1],
    };
    const api = createFakeApi([{ Result: true, Items: [withAll, beyondTheCap], Total: 2 }]);

    const page = await api.client.publishing.posts.list({
      campaignId: postColumns.CampaignId,
      withPostlogs: 1,
      withMessages: 1,
      withCampaigns: 1,
      withTags: 1,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/post?campaignId=002000000000001&withPostlogs=1&withMessages=1&withCampaigns=1&withTags=1`,
        body: undefined,
      },
    ]);
    expect(page.Items).toEqual([
      {
        ...withAll,
        Credentials: [profiles[0]],
        Playlists: ['PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf'],
        Message: { ...message, AltTexts: ['A chart'] },
      },
      { ...beyondTheCap, Credentials: [profiles[1]] },
    ]);
    expect(page.Items[1]).not.toHaveProperty('Campaign');
    expect(page.Items[1]).not.toHaveProperty('Message');
  });

  it('sends boolean flags as getBoolean reads them', async () => {
    // VariableValidation.php:107-123: 'true' is true and 'false' is false.
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await api.client.publishing.posts.list({ withCampaigns: true, withTags: false });

    expect(api.requests[0].url).toBe(`${API}/post?withCampaigns=true&withTags=false`);
  });

  it('listAll reads the embedded message the same way', async () => {
    const api = createFakeApi([
      {
        Result: true,
        Items: [
          {
            ...postRow,
            Credentials: profiles[0],
            Message: { Id: postColumns.MessageId, AltTexts: null },
            Playlists: '',
          },
        ],
        Total: 1,
      },
    ]);

    const posts = await Array.fromAsync(
      api.client.publishing.posts.listAll({ withMessages: true }),
    );

    expect(api.requests[0].url).toBe(`${API}/post?withMessages=true&_page=0&_count=100`);
    expect(posts[0].Message?.AltTexts).toEqual([]);
    expect(posts[0].Playlists).toBeNull();
  });

  it('reads a stored playlist column that is not valid JSON as no playlists', async () => {
    // Post.php:1466: jsondecode(...) ?? [].
    const api = createFakeApi([
      { Result: true, Items: [{ ...postRow, Playlists: 'PLrAXtmErZgOeiKm4sgNO' }], Total: 1 },
    ]);

    const page = await api.client.publishing.posts.list();

    expect(page.Items[0].Playlists).toEqual([]);
  });

  it('reads a stored playlist column holding a JSON object as no playlists', async () => {
    // PostForm.php:302-309 takes any array as the playlists, and Post.php:1447-1451 stores it with
    // jsonencode(), which writes an array with keys as a JSON object.
    const api = createFakeApi([
      {
        Result: true,
        Items: [{ ...postRow, Playlists: '{"main":"PLrAXtmErZgOeiKm4"}' }],
        Total: 1,
      },
    ]);

    const page = await api.client.publishing.posts.list();

    expect(page.Items[0].Playlists).toEqual([]);
  });
});

describe('publishing.posts writes', () => {
  const scheduled = { ...postData, Status: 'draft', StartDateTime: '2026-12-08 10:00:00' };

  it('create posts the message, the profiles, the time and the status, and returns the post', async () => {
    // PostController.php:814-856 reads status, startDateTime, messageId and credentialIds
    // (:479-516) and answers getPostData().
    const api = createFakeApi([{ Result: true, Post: scheduled }]);

    const post = await api.client.publishing.posts.create({
      messageId: postColumns.MessageId,
      credentialIds: profiles.join(','),
      startDateTime: 1796724000,
      status: 'draft',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/post`,
        body: 'messageId=005000000000001&credentialIds=003000000000001%2C003000000000002&startDateTime=1796724000&status=draft',
      },
    ]);
    expect(post).toEqual({ ...scheduled, Credentials: profiles });
  });

  it('create posts the first comment as the nested object the API reads, the targeting preset and the workflow', async () => {
    // PostController.php:129-150 reads firstComment with getArray (firstComment[text],
    // firstComment[media]), :518-520 targetingPresetId (0tp) and :485-508 workflowId (cwf).
    // getPostData adds FirstComment (:435-443) through FirstCommentApiAdapter::mapComment
    // (api/lib/FirstCommentApiAdapter.php:23-42), whose Media holds Media::getData() of each item
    // (Objects/Comment.php:57-72); comment ids carry fct (AppIds.php:93).
    const firstComment = {
      Id: 'fct000000000001',
      Network: 'LinkedIn',
      Status: 'pending',
      ScheduledAt: '2026-12-08 10:00:00',
      Text: 'More in the comments',
      CampaignId: null,
      LinkTitle: null,
      LinkUrl: null,
      ImageUrl: null,
      Media: [mediaItem],
    };
    const sent = { ...scheduled, Status: 'pending', FirstComment: firstComment };
    const api = createFakeApi([{ Result: true, Post: sent }]);

    const post = await api.client.publishing.posts.create({
      messageId: postColumns.MessageId,
      credentialIds: profiles[0],
      firstComment: { text: 'More in the comments', media: mediaItem.Id },
      targetingPresetId: '0tp000000000001',
      workflowId: 'cwf000000000001',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/post`,
        body:
          'messageId=005000000000001&credentialIds=003000000000001' +
          '&firstComment%5Btext%5D=More+in+the+comments&firstComment%5Bmedia%5D=026000000000001' +
          '&targetingPresetId=0tp000000000001&workflowId=cwf000000000001',
      },
    ]);
    expect(post).toEqual({ ...sent, Credentials: profiles });
  });

  it('update posts what changes to the post, which the API routes to its update action', async () => {
    // POST /post/:id reaches putAction (PostController.php:858-944), which reads status,
    // startDateTime, messageId, credentialIds and targetingPresetId and answers getPostData().
    const api = createFakeApi([{ Result: true, Post: scheduled }]);

    const post = await api.client.publishing.posts.update(postColumns.Id, {
      startDateTime: 1796724000,
      status: 'draft',
      targetingPresetId: '',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/post/004000000000001`,
        body: 'startDateTime=1796724000&status=draft&targetingPresetId=',
      },
    ]);
    expect(post).toEqual({ ...scheduled, Credentials: profiles });
  });

  it('update removes the first comment with the text null, which the API reads as clearing it', async () => {
    // PostController.php:152-160: an empty value or 'null', in any case, clears the first comment.
    const api = createFakeApi([{ Result: true, Post: scheduled }]);

    await api.client.publishing.posts.update(postColumns.Id, { firstComment: null });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/post/004000000000001`, body: 'firstComment=null' },
    ]);
  });

  it('changeCampaign posts the campaign to the post, and returns the post', async () => {
    // PostController.php:946-982 reads campaignId and answers the post's getData() read back.
    const moved = { ...postData, CampaignId: '002000000000002' };
    const api = createFakeApi([{ Result: true, Post: moved }]);

    const post = await api.client.publishing.posts.changeCampaign(postColumns.Id, {
      campaignId: '002000000000002',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/post/004000000000001/change-campaign`,
        body: 'campaignId=002000000000002',
      },
    ]);
    expect(post).toEqual({ ...moved, Credentials: profiles });
  });
});
