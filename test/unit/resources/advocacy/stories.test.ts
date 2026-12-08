import { describe, it, expect } from 'vitest';
import { StoriesResource } from '../../../../src/resources/advocacy/stories.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('StoriesResource', () => {
  it('get calls GET /story/{id} and returns Item', async () => {
    const http = createMockHttpClient();
    const stories = new StoriesResource(http);
    const mockStory = { ID: 's1', Title: 'Test Story' };
    (http.get as any).mockResolvedValue({ Result: true, Item: mockStory });

    const result = await stories.get('s1');

    expect(http.get).toHaveBeenCalledWith('/story/s1');
    expect(result).toEqual(mockStory);
  });

  it('list calls GET /story with params', async () => {
    const http = createMockHttpClient();
    const stories = new StoriesResource(http);
    const mockResponse = { Result: true, Items: [{ ID: 's1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await stories.list({ boardId: 'b1' });

    expect(http.get).toHaveBeenCalledWith('/story', { boardId: 'b1' });
    expect(result).toEqual({ Items: [{ ID: 's1' }], Total: 1 });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const stories = new StoriesResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ ID: 's1' }, { ID: 's2' }],
      Total: 2,
    });

    const items = [];
    for await (const item of stories.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(2);
  });

  it('create calls POST /story and returns Item', async () => {
    const http = createMockHttpClient();
    const stories = new StoriesResource(http);
    const mockStory = { ID: 's1', Title: 'New Story' };
    (http.post as any).mockResolvedValue({ Result: true, Item: mockStory });

    const params = { title: 'New Story', description: 'Desc', campaignId: 'c1' };
    const result = await stories.create(params);

    expect(http.post).toHaveBeenCalledWith('/story', params);
    expect(result).toEqual(mockStory);
  });

  it('create forwards postlogId and generateMessages for repost stories', async () => {
    const http = createMockHttpClient();
    const stories = new StoriesResource(http);
    const mockStory = { ID: 's1', Title: null, PostlogId: '007x', Type: 'post-attachment' };
    (http.post as any).mockResolvedValue({ Result: true, Item: mockStory });

    const params = { boardId: 'b1', postlogId: '007x', generateMessages: true };
    const result = await stories.create(params);

    expect(http.post).toHaveBeenCalledWith('/story', params);
    expect(result).toEqual(mockStory);
  });

  it('update calls POST /story/{id} and returns Item', async () => {
    const http = createMockHttpClient();
    const stories = new StoriesResource(http);
    const mockStory = { ID: 's1', Title: 'Updated' };
    (http.post as any).mockResolvedValue({ Result: true, Item: mockStory });

    const result = await stories.update('s1', { title: 'Updated' });

    expect(http.post).toHaveBeenCalledWith('/story/s1', { title: 'Updated' });
    expect(result).toEqual(mockStory);
  });

  it('delete calls DELETE /story/{id}', async () => {
    const http = createMockHttpClient();
    const stories = new StoriesResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await stories.delete('s1');

    expect(http.delete).toHaveBeenCalledWith('/story/s1');
    expect(result).toBeUndefined();
  });
});

describe('advocacy.stories at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  // StoryController.php:920-933,973: the story as Mapper::getArrayFor gives it, without the crawl
  // dates (:812-818); the fields are the Story object's (Story.php), Type and Status from
  // StoryType.php:14 and StoryStatus.php:16.
  const story = {
    ID: '0AS000000000001',
    Created: '2026-03-01 09:00:00',
    Modified: '2026-03-01 09:00:00',
    AccountId: '001000000000001',
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    BoardId: 'brd000000000001',
    CampaignId: '002000000000001',
    PublishDate: '2026-03-02 09:00:00',
    ExpirationDate: '2026-04-02 09:00:00',
    IsFeatured: false,
    Title: 'Product launch',
    Description: 'Share the Q4 launch.',
    ImageUrl: null,
    LinkTitle: null,
    LinkUrl: null,
    LinkDescription: null,
    LinkContent: null,
    Type: 'text',
    Status: 'approved',
    ShareCount: 0,
    AltTexts: null,
    VideoTitle: null,
    VideoPreview: null,
    VideoSubtitle: null,
    PreviewFrame: null,
    WorkflowId: null,
    Messages: [],
    Media: [],
    Topics: [],
    Tags: ['Product Launch', 'Q4 Report'],
  };

  it('list sends the docs example filters', async () => {
    // StoryController.php:832-911: _count (:838-840), _order (:845-866), boardId, status (:873-876)
    // and q (:908).
    const api = createFakeApi([{ Result: true, Items: [story], Total: 1 }]);

    const page = await api.client.advocacy.stories.list({
      boardId: 'brd000000000001',
      q: 'spring',
      status: 'published',
      _count: 20,
      _order: 'publishDate,0',
    });

    expect(api.requests).toMatchObject([{ method: 'GET' }]);
    expect([...new URL(api.requests[0].url).searchParams]).toEqual([
      ['boardId', 'brd000000000001'],
      ['q', 'spring'],
      ['status', 'published'],
      ['_count', '20'],
      ['_order', 'publishDate,0'],
    ]);
    expect(page).toEqual({ Items: [story], Total: 1 });
  });

  it('list sends the approval, author, topic, tag, featured and repost filters', async () => {
    // StoryController.php:878-906: approveStatus is one of three values, createdBy and topicIds
    // are ids as a list or comma-separated (ObjectIdValidation.php:107-125), tagIds comma-separated,
    // isFeatured and isRepost getBoolean ('true'/'false', VariableValidation.php:107-123).
    const api = createFakeApi([{ Result: true, Items: [], Total: 0 }]);

    await api.client.advocacy.stories.list({
      approveStatus: 'pending',
      createdBy: ['00A000000000001', '00A000000000002'],
      topicIds: 'tpc000000000001,tpc000000000002',
      tagIds: '0AF000000000001',
      isFeatured: false,
      isRepost: true,
    });

    expect([...new URL(api.requests[0].url).searchParams]).toEqual([
      ['approveStatus', 'pending'],
      ['createdBy[]', '00A000000000001'],
      ['createdBy[]', '00A000000000002'],
      ['topicIds', 'tpc000000000001,tpc000000000002'],
      ['tagIds', '0AF000000000001'],
      ['isFeatured', 'false'],
      ['isRepost', 'true'],
    ]);
  });

  it('create sends tag names as a list, as the docs example writes them', async () => {
    // StoryController.php:481-518 reads tags with getArray (TagNamesInput.php:36-74).
    const api = createFakeApi([{ Result: true, Item: story }]);

    const created = await api.client.advocacy.stories.create({
      boardId: 'brd000000000001',
      title: 'Product launch',
      description: 'Share the Q4 launch.',
      campaignId: '002000000000001',
      tags: ['Product Launch', 'Q4 Report'],
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/story` }]);
    expect([...new URLSearchParams(api.requests[0].body)]).toEqual([
      ['boardId', 'brd000000000001'],
      ['title', 'Product launch'],
      ['description', 'Share the Q4 launch.'],
      ['campaignId', '002000000000001'],
      ['tags[]', 'Product Launch'],
      ['tags[]', 'Q4 Report'],
    ]);
    expect(created).toEqual(story);
  });

  it('update replaces the tags by name', async () => {
    // StoryController.php:976-1043 builds the update from the same input (:385-469).
    const api = createFakeApi([{ Result: true, Item: { ...story, Tags: ['Launch'] } }]);

    const updated = await api.client.advocacy.stories.update(story.ID, { tags: ['Launch'] });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/story/${story.ID}`, body: 'tags%5B%5D=Launch' },
    ]);
    expect(updated.Tags).toEqual(['Launch']);
  });
});
