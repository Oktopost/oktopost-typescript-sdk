import { describe, it, expect, expectTypeOf } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { BOARD, story, storyRow } from '../../../fixtures/advocacy/rows.js';

const API = 'https://api.oktopost.com/v2';

describe('advocacy.stories', () => {
  it('get reads the story and resolves to the Item', async () => {
    // StoryController::getAction answers ['Result', 'Item' => the mapped story]
    // (StoryController.php:928-934).
    const api = createFakeApi([{ Result: true, Item: story }]);

    const result = await api.client.advocacy.stories.get(story.ID);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/story/${story.ID}`, body: undefined },
    ]);
    expect(result).toEqual({ ...story, Postlog: null });
  });

  it('get gives empty maps for a story without messages, media or topics', async () => {
    // StoryQuery::onLoadAll falls back to [] (StoryQuery.php:107-120).
    const bare = { ...story, Messages: [], Media: [], Topics: [], Tags: [] };
    const api = createFakeApi([{ Result: true, Item: bare }]);

    const result = await api.client.advocacy.stories.get(story.ID);

    expect(result).toEqual({ ...bare, Messages: {}, Media: {}, Topics: {}, Postlog: null });
  });

  it('list sends the docs example filters and keeps Count and Offset', async () => {
    // StoryController.php:832-911: _count (:838-840), _order (:845-866), boardId, status (:873-876)
    // and q (:908); the answer is StoryQuery::queryByPageNumber() (StoryQuery.php:343-363).
    const rows = [storyRow(1)];
    const api = createFakeApi([{ Result: true, Count: 1, Offset: 0, Total: 1, Items: rows }]);

    const page = await api.client.advocacy.stories.list({
      boardId: BOARD,
      q: 'spring',
      status: 'published',
      _count: 20,
      _order: 'publishDate,0',
    });

    expect(api.requests).toMatchObject([{ method: 'GET', body: undefined }]);
    const url = new URL(api.requests[0].url);
    expect(`${url.origin}${url.pathname}`).toBe(`${API}/story`);
    expect([...url.searchParams]).toEqual([
      ['boardId', BOARD],
      ['q', 'spring'],
      ['status', 'published'],
      ['_count', '20'],
      ['_order', 'publishDate,0'],
    ]);
    expect(page).toEqual({ Count: 1, Offset: 0, Total: 1, Items: rows });
    expectTypeOf(page.Count).toEqualTypeOf<number>();
    expectTypeOf(page.Offset).toEqualTypeOf<number>();
  });

  it('list sends the approval, author, topic, tag, featured and repost filters', async () => {
    // StoryController.php:878-906: approveStatus is one of three values, createdBy and topicIds
    // are ids as a list or comma-separated (ObjectIdValidation.php:107-125), tagIds comma-separated,
    // isFeatured and isRepost a flag.
    const api = createFakeApi([{ Result: true, Count: 0, Offset: 0, Total: 0, Items: [] }]);

    const page = await api.client.advocacy.stories.list({
      approveStatus: 'pending',
      createdBy: ['00A000000000001', '00A000000000002'],
      topicIds: 'TPC000000000001,TPC000000000002',
      tagIds: '0AF000000000001',
      isFeatured: false,
      isRepost: true,
    });

    expect(api.requests).toMatchObject([{ method: 'GET', body: undefined }]);
    const url = new URL(api.requests[0].url);
    expect(`${url.origin}${url.pathname}`).toBe(`${API}/story`);
    expect([...url.searchParams]).toEqual([
      ['approveStatus', 'pending'],
      ['createdBy[]', '00A000000000001'],
      ['createdBy[]', '00A000000000002'],
      ['topicIds', 'TPC000000000001,TPC000000000002'],
      ['tagIds', '0AF000000000001'],
      ['isFeatured', '0'],
      ['isRepost', '1'],
    ]);
    expect(page).toEqual({ Count: 0, Offset: 0, Total: 0, Items: [] });
  });

  it('create sends tag names as a list, as the docs example writes them', async () => {
    // StoryController.php:481-518 reads tags with getArray (TagNamesInput.php:36-74); postAction
    // answers the saved story as Item (:936-974).
    const api = createFakeApi([{ Result: true, Item: story }]);

    const created = await api.client.advocacy.stories.create({
      boardId: BOARD,
      title: 'Product launch',
      description: 'Share the Q4 launch.',
      campaignId: '002000000000001',
      tags: ['Product Launch', 'Q4 Report'],
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/story` }]);
    expect([...new URLSearchParams(api.requests[0].body)]).toEqual([
      ['boardId', BOARD],
      ['title', 'Product launch'],
      ['description', 'Share the Q4 launch.'],
      ['campaignId', '002000000000001'],
      ['tags[]', 'Product Launch'],
      ['tags[]', 'Q4 Report'],
    ]);
    expect(created).toEqual({ ...story, Postlog: null });
  });

  it('create sends postlogId and generateMessages for a repost story and resolves to it', async () => {
    // StoryController.php:337-393 reads postlogId, :966-969 generateMessages. StoryObjects.php:770-799
    // saves a repost without a title, with the default advocacy campaign and the post's text; the
    // loaded story carries the postlog's data (StoryQueryObjectsLoader.php:463-483, Postlog.php:145-173).
    const repost = {
      ...story,
      ID: '0AS000000000002',
      CampaignId: '002000000000009',
      Title: null,
      Description: 'We just shipped the Q4 report.',
      Type: 'post-attachment',
      PostlogId: '007000000000001',
      Messages: [],
      Media: [],
      Topics: [],
      Tags: [],
      Postlog: {
        Id: '007000000000001',
        Created: '2026-11-30 10:00:00',
        Modified: '2026-11-30 10:05:00',
        Status: 'success',
        AccountId: '001000000000001',
        CampaignId: '002000000000001',
        PostId: '004000000000001',
        MessageId: '005000000000001',
        CredentialId: '003000000000001',
        Network: 'LinkedIn',
        GroupId: '',
        GroupName: '',
        RemoteId: 'urn:li:share:7000000000000000001',
        Error: '',
        ErrorCode: '',
        Note: '',
        LinkId: '',
        Clicks: 0,
        Converts: 0,
        Comments: 0,
        NewComments: 0,
        Likes: 3,
        NextDataUpdate: '2026-12-01 10:00:00',
        LastCommentFound: '',
        RemoteUrl: 'https://www.linkedin.com/feed/update/urn:li:share:7000000000000000001',
        UpdateKey: '',
        SDBId: null,
        PublishedDate: '2026-11-30 10:00:00',
        PrivacyStatus: null,
      },
    };
    const api = createFakeApi([{ Result: true, Item: repost }]);

    const created = await api.client.advocacy.stories.create({
      boardId: BOARD,
      postlogId: '007000000000001',
      generateMessages: true,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/story`,
        body: `boardId=${BOARD}&postlogId=007000000000001&generateMessages=1`,
      },
    ]);
    expect(created).toEqual({ ...repost, Messages: {}, Media: {}, Topics: {} });
  });

  it('update replaces the tags by name', async () => {
    // StoryController.php:976-1043 builds the update from the same input (:385-469) and answers
    // the saved story as Item.
    const updated = {
      ...story,
      ModifiedBy: '00A000000000001',
      Tags: [{ Id: '0AF000000000003', Tag: 'Launch' }],
    };
    const api = createFakeApi([{ Result: true, Item: updated }]);

    const result = await api.client.advocacy.stories.update(story.ID, { tags: ['Launch'] });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/story/${story.ID}`, body: 'tags%5B%5D=Launch' },
    ]);
    expect(result).toEqual({ ...updated, Postlog: null });
  });

  it('sends an empty tags to create a story without tags and to remove the tags of one', async () => {
    // The API clears the tags for an empty parameter and keeps them when there is none.
    const answer = { Result: true, Item: { ...story, Tags: [] } };
    const api = createFakeApi([answer, answer, answer]);
    const { stories } = api.client.advocacy;

    await stories.create({ boardId: BOARD, postlogId: '007000000000001', tags: [] });
    await stories.update(story.ID, { tags: [] });
    await stories.update(story.ID, { title: 'Launch', tags: undefined });

    expect(api.requests.map(({ body }) => body)).toEqual([
      `boardId=${BOARD}&postlogId=007000000000001&tags=`,
      'tags=',
      'title=Launch',
    ]);
  });
});
