import { describe, it, expect } from 'vitest';
import { PostsResource } from '../../../../src/resources/publishing/posts.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('PostsResource', () => {
  it('get calls GET /post/{id} and returns Post', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    const mockPost = { Id: '004001', Status: 'pending', Credentials: 'cred1' };
    (http.get as any).mockResolvedValue({ Result: true, Post: mockPost });

    const result = await posts.get('004001');

    expect(http.get).toHaveBeenCalledWith('/post/004001', undefined);
    expect(result).toEqual({ ...mockPost, Credentials: ['cred1'] });
  });

  it('get merges Stats into Post when stats=1', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    const mockPost = { Id: '004001', Status: 'complete' };
    const mockStats = { LinkClicks: 10, Conversions: 2, Comments: 5, Likes: 20, Shares: 3, ImpressionsAdded: 100 };
    (http.get as any).mockResolvedValue({ Result: true, Post: mockPost, Stats: mockStats });

    const result = await posts.get('004001', { stats: 1 });

    expect(http.get).toHaveBeenCalledWith('/post/004001', { stats: 1 });
    expect(result.Stats).toEqual(mockStats);
    expect(result.Id).toBe('004001');
  });

  it('list calls GET /post with params', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    const mockResponse = { Result: true, Items: [{ Id: '004001', Credentials: 'cred1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await posts.list({ campaignId: '002abc', status: 'pending' });

    expect(http.get).toHaveBeenCalledWith('/post', { campaignId: '002abc', status: 'pending' });
    expect(result).toEqual({ ...mockResponse, Items: [{ Id: '004001', Credentials: ['cred1'] }] });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: '1' }],
      Total: 1,
    });

    const items = [];
    for await (const item of posts.listAll({ campaignId: '002abc' })) {
      items.push(item);
    }

    expect(items).toHaveLength(1);
  });

  it('create calls POST /post', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    const mockPost = { Id: '004002', Status: 'pending', Credentials: 'cred1|cred2' };
    (http.post as any).mockResolvedValue({ Result: true, Post: mockPost });

    const params = { messageId: 'msg1', credentialIds: 'cred1,cred2' };
    const result = await posts.create(params);

    expect(http.post).toHaveBeenCalledWith('/post', params);
    expect(result).toEqual({ ...mockPost, Credentials: ['cred1', 'cred2'] });
  });

  it('update calls POST /post/{id}', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    const mockPost = { Id: '004001', Status: 'draft', Credentials: 'cred1' };
    (http.post as any).mockResolvedValue({ Result: true, Post: mockPost });

    const result = await posts.update('004001', { status: 'draft' });

    expect(http.post).toHaveBeenCalledWith('/post/004001', { status: 'draft' });
    expect(result).toEqual({ ...mockPost, Credentials: ['cred1'] });
  });

  it('create passes firstComment, targetingPresetId, and workflowId', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    const mockPost = { Id: '004003', Status: 'draft', Credentials: 'cred1' };
    (http.post as any).mockResolvedValue({ Result: true, Post: mockPost });

    const params = {
      messageId: 'msg1',
      credentialIds: 'cred1',
      firstComment: { text: 'Nice post' },
      targetingPresetId: 'tp1',
      workflowId: 'wf1',
    };
    const result = await posts.create(params);

    expect(http.post).toHaveBeenCalledWith('/post', params);
    expect(result).toEqual({ ...mockPost, Credentials: ['cred1'] });
  });

  it('changeCampaign calls POST /post/{id}/change-campaign and returns Post', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    const mockPost = { Id: '004001', CampaignId: '002new', Credentials: 'cred1' };
    (http.post as any).mockResolvedValue({ Result: true, Post: mockPost });

    const result = await posts.changeCampaign('004001', { campaignId: '002new' });

    expect(http.post).toHaveBeenCalledWith('/post/004001/change-campaign', {
      campaignId: '002new',
    });
    expect(result).toEqual({ ...mockPost, Credentials: ['cred1'] });
  });

  it('delete calls DELETE /post/{id}', async () => {
    const http = createMockHttpClient();
    const posts = new PostsResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await posts.delete('004001');

    expect(http.delete).toHaveBeenCalledWith('/post/004001');
    expect(result.Result).toBe(true);
  });
});

describe('publishing.posts at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  // The Post columns (PostMapper.php:15-45 lists them), as every posts endpoint sends them.
  const columns = {
    Id: '004000000000001',
    Created: '2026-12-01 09:00:00',
    Modified: '2026-12-01 09:00:00',
    Status: 'complete',
    AccountId: '001000000000001',
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    Source: 'API',
    ContentSource: '',
    Queued: 0,
    CampaignId: '002000000000001',
    BoardId: null,
    MessageId: '005000000000001',
    MessageChildId: '',
    MessageStatus: 'default',
    Network: 'LinkedIn',
    StartDateTime: '2026-12-01 10:00:00',
    Groups: '',
    GroupsCount: 0,
    TotalCount: 2,
    TargetGeo: '',
    UpdateStatus: 0,
    Flag: '',
    Clicks: 4,
    Converts: 0,
    Comments: 1,
    NewComments: 0,
    Likes: 7,
    Utm: '',
    ApproveStatus: 'approved',
  };
  const profiles = ['003000000000001', '003000000000002'];

  it('list splits the profile ids GET /post joins with a comma', async () => {
    // QueryPosts.php:41-44 selects p.* with GROUP_CONCAT(pc.CredentialId separator ",").
    const api = createFakeApi([
      { Result: true, Items: [{ ...columns, Credentials: profiles.join(',') }], Total: 1 },
    ]);

    const page = await api.client.publishing.posts.list({ campaignId: columns.CampaignId });

    expect(api.requests[0].url).toBe(`${API}/post?campaignId=002000000000001`);
    expect(page).toEqual({ Result: true, Items: [{ ...columns, Credentials: profiles }], Total: 1 });
  });

  it('listAll splits them too', async () => {
    const api = createFakeApi([
      { Result: true, Items: [{ ...columns, Credentials: profiles.join(',') }], Total: 1 },
    ]);

    const posts = [];
    for await (const post of api.client.publishing.posts.listAll({ campaignId: columns.CampaignId })) {
      posts.push(post);
    }

    expect(posts).toEqual([{ ...columns, Credentials: profiles }]);
  });

  it('list names the request when a successful answer has no list of posts', async () => {
    const api = createFakeApi([{ Result: true }]);

    await expect(api.client.publishing.posts.list()).rejects.toThrow(
      "The response from GET /post (status 200) has no 'Items'",
    );
  });

  it('get splits the ids Post::getData joins with a pipe, and keeps Stats and Postlogs', async () => {
    // PostController.php:749-773: Post from getPostData (Post::getData joins Credentials with "|",
    // Post.php:560-579), Postlogs through PostlogMapper (PostController.php:755-760,574-578) and
    // Stats filtered to six keys (:762-770).
    const sent = {
      ...columns,
      Credentials: profiles.join('|'),
      Playlists: null,
      MessageIds: ['005000000000001'],
    };
    const postlogs = profiles.map((CredentialId, index) => ({
      Id: `0PL00000000000${index + 1}`,
      PostId: columns.Id,
      CampaignId: columns.CampaignId,
      MessageId: columns.MessageId,
      CredentialId,
      LinkId: '',
      LinkIds: [],
      Created: '2026-12-01 10:00:00',
      Modified: '2026-12-01 10:00:04',
      Status: index === 0 ? 'success' : 'error',
      Network: 'LinkedIn',
      RemoteId: index === 0 ? 'urn:li:share:7200000000000000001' : '',
      RemoteUrl: '',
      Error: index === 0 ? '' : 'The access token expired',
    }));
    const stats = { LinkClicks: 4, Conversions: 0, Comments: 1, Likes: 7, Shares: 0, ImpressionsAdded: 310 };
    const api = createFakeApi([{ Result: true, Post: sent, Postlogs: postlogs, Stats: stats }]);

    const post = await api.client.publishing.posts.get(columns.Id, { postlogs: 1, stats: 1 });

    expect(api.requests[0].url).toBe(`${API}/post/004000000000001?postlogs=1&stats=1`);
    expect(post).toEqual({ ...sent, Credentials: profiles, Postlogs: postlogs, Stats: stats });
  });

  it('create, update and changeCampaign split the ids joined with a pipe', async () => {
    // PostController::postAction, putAction and changeCampaignAction answer
    // ['Post' => getPostData($post)] (Post.php:564).
    const sent = { ...columns, Credentials: profiles.join('|') };
    const api = createFakeApi([
      { Result: true, Post: sent },
      { Result: true, Post: sent },
      { Result: true, Post: sent },
    ]);
    const { posts } = api.client.publishing;

    const results = [
      await posts.create({ messageId: columns.MessageId, credentialIds: profiles.join(',') }),
      await posts.update(columns.Id, { status: 'draft' }),
      await posts.changeCampaign(columns.Id, { campaignId: columns.CampaignId }),
    ];

    expect(results).toEqual(Array(3).fill({ ...sent, Credentials: profiles }));
  });

  it('a post without profiles has an empty list', async () => {
    // Post.php:564 implodes no credentials into ''.
    const api = createFakeApi([{ Result: true, Post: { ...columns, Credentials: '' } }]);

    const post = await api.client.publishing.posts.get(columns.Id);

    expect(post.Credentials).toEqual([]);
  });
});
