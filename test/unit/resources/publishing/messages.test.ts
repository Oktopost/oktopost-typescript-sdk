import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { mediaItem } from '../../../fixtures/media/media.js';

describe('publishing.messages at the fetch boundary', () => {
  const API = 'https://api.oktopost.com/v2';
  // The Message columns (Message.php:109-153) without Extra and OriginMessageId, which
  // Api\QueryMessageAssets unsets (:19-25). The video and alt-text columns are TEXT DEFAULT NULL
  // (squids/db/2021/03/18/message_add_video_fields/init.sql:5-7, 2021/04/27/AltText_Message/main.sql:4).
  const columns = {
    Id: '005000000000001',
    Created: '2026-12-01 09:00:00',
    Modified: '2026-12-01 09:00:00',
    Status: 'default',
    AccountId: '001000000000001',
    CreatedBy: '00A000000000001',
    ModifiedBy: '00A000000000001',
    CampaignId: '002000000000001',
    Network: 'LinkedIn',
    Subject: '',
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
    Type: 'image',
    VideoTitle: null,
    VideoPreview: null,
    PreviewFrame: null,
    VideoSubtitle: null,
    LatestScheduleDate: null,
    AverageEngagement: null,
    Shares: null,
    Language: null,
    IsFeatured: 0,
    FeaturedAt: '0000-00-00 00:00:00',
  };

  it('list reads the stored alt texts as a list, and an empty column as none', async () => {
    // Api\QueryMessageAssets selects m.*, so AltTexts is the JSON text Message::setAltTexts
    // stored, or null (Message.php:880-891).
    const api = createFakeApi([
      {
        Result: true,
        Items: [
          { ...columns, AltTexts: '["A cat","A dog"]' },
          { ...columns, AltTexts: null },
          { ...columns, AltTexts: '' },
        ],
        Total: 3,
      },
    ]);

    const page = await api.client.publishing.messages.list({ campaignId: columns.CampaignId });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/message?campaignId=002000000000001`, body: undefined },
    ]);
    expect(page.Total).toBe(3);
    expect(page.Items.map((message) => message.AltTexts)).toEqual([['A cat', 'A dog'], [], []]);
    expect(page.Items[0]).toEqual({ ...columns, AltTexts: ['A cat', 'A dog'] });
  });

  it('listAll reads them the same way', async () => {
    const api = createFakeApi([
      { Result: true, Items: [{ ...columns, AltTexts: '["A cat"]' }], Total: 1 },
    ]);

    const messages = [];
    for await (const message of api.client.publishing.messages.listAll({ ids: columns.Id })) {
      messages.push(message);
    }

    expect(messages).toEqual([{ ...columns, AltTexts: ['A cat'] }]);
  });

  it('a stored value that is not a JSON list reads as no alt texts, as get() reads it', async () => {
    // Message::getAltTexts answers jsondecode_a(...) ?? [] (Message.php:897-903).
    const api = createFakeApi([
      {
        Result: true,
        Items: [
          { ...columns, AltTexts: '["A cat"' },
          { ...columns, AltTexts: '"A cat"' },
        ],
        Total: 2,
      },
    ]);

    const page = await api.client.publishing.messages.list({ campaignId: columns.CampaignId });

    expect(page.Items.map((message) => message.AltTexts)).toEqual([[], []]);
  });

  it('list names the request when a successful answer has no list of messages', async () => {
    const api = createFakeApi([{ Result: true }]);

    await expect(api.client.publishing.messages.list({ ids: columns.Id })).rejects.toThrow(
      "The response from GET /message (status 200) has no 'Items'",
    );
  });

  it('get reads the message at its path, and keeps the list Message::getData sends', async () => {
    // MessageController.php:533-540 answers getMessageData() (:238-265): Message::getData, which
    // replaces AltTexts with getAltTexts() and adds IsNative (Message.php:570-584), without Extra,
    // and with Media, each media item without VideoPreview.
    const media = Object.fromEntries(
      Object.entries(mediaItem).filter(([key]) => key !== 'VideoPreview'),
    );
    const sent = { ...columns, AltTexts: ['A cat'], IsNative: false, Media: [media] };
    const api = createFakeApi([{ Result: true, Message: sent }]);

    const message = await api.client.publishing.messages.get(columns.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/message/005000000000001`, body: undefined },
    ]);
    expect(message).toEqual(sent);
  });

  it('get sends withTags and keeps the tag names', async () => {
    // MessageController.php:537-539, 253-262: Tags with withTags.
    const sent = { ...columns, AltTexts: [], IsNative: false, Media: [], Tags: ['Launch'] };
    const api = createFakeApi([{ Result: true, Message: sent }]);

    const message = await api.client.publishing.messages.get(columns.Id, { withTags: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/message/005000000000001?withTags=1`, body: undefined },
    ]);
    expect(message).toEqual(sent);
  });

  it('create sends tag names as a list, as the docs example writes them', async () => {
    // MessageController.php:125-152 reads tags with getArray (TagNamesInput.php:36-74); create and
    // update answer getMessageData($message, true), which adds Tags (MessageController.php:229, 238-262).
    const sent = {
      ...columns,
      Network: 'Facebook',
      Message: 'Oktopost Rocks',
      AltTexts: [],
      IsNative: false,
      Media: [],
      Tags: ['Product Launch', 'Q4 Report'],
    };
    const api = createFakeApi([{ Result: true, Message: sent }]);

    const message = await api.client.publishing.messages.create({
      network: 'Facebook',
      campaignId: '002000000000001',
      message: 'Oktopost Rocks',
      tags: ['Product Launch', 'Q4 Report'],
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/message` }]);
    expect([...new URLSearchParams(api.requests[0].body)]).toEqual([
      ['network', 'Facebook'],
      ['campaignId', '002000000000001'],
      ['message', 'Oktopost Rocks'],
      ['tags[]', 'Product Launch'],
      ['tags[]', 'Q4 Report'],
    ]);
    expect(message).toEqual(sent);
  });

  it('create sends the networks the API added, such as TikTok', async () => {
    // MessageController.php:581-597 accepts any Network::byLowercaseNetwork() key (Network.php:13-24).
    const sent = { ...columns, Network: 'TikTok', AltTexts: [], IsNative: false, Media: [] };
    const api = createFakeApi([{ Result: true, Message: { ...sent, Tags: [] } }]);

    const message = await api.client.publishing.messages.create({
      network: 'TikTok',
      campaignId: '002000000000001',
      message: 'Our new report is out',
      media: '026000000000001',
    });

    expect([...new URLSearchParams(api.requests[0].body)]).toContainEqual(['network', 'TikTok']);
    expect(message.Network).toBe('TikTok');
  });

  it('update sends media, the video title and tags', async () => {
    // MessageController.php:626-703: media (:462-470, 519-522), title for YouTube (:485-491),
    // tags and tagIds (:154-185).
    const sent = {
      ...columns,
      Network: 'Youtube',
      Subject: 'Launch video',
      AltTexts: [],
      IsNative: false,
      Media: [],
      Tags: ['Launch'],
    };
    const api = createFakeApi([{ Result: true, Message: sent }]);

    const message = await api.client.publishing.messages.update(columns.Id, {
      media: '026000000000001,026000000000002',
      title: 'Launch video',
      tags: ['Launch'],
    });

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/message/${columns.Id}` }]);
    expect([...new URLSearchParams(api.requests[0].body)]).toEqual([
      ['media', '026000000000001,026000000000002'],
      ['title', 'Launch video'],
      ['tags[]', 'Launch'],
    ]);
    expect(message).toEqual(sent);
  });

  it('update sends an empty media and tagIds to remove them', async () => {
    // MessageController.php:519-522 and 653-656: a media param that is empty sets no media;
    // :165-184 saves the empty tag set an empty tagIds gives.
    const sent = { ...columns, AltTexts: [], IsNative: false, Media: [], Tags: [] };
    const api = createFakeApi([{ Result: true, Message: sent }]);

    await api.client.publishing.messages.update(columns.Id, { media: '', tagIds: '' });

    expect(api.requests[0].body).toBe('media=&tagIds=');
  });

  it('sends an empty tags to create a message without tags and to remove the tags of one', async () => {
    // Without the parameter a new message takes the tags of its campaign, and an update keeps the
    // tags the message has.
    const answer = {
      Result: true,
      Message: { ...columns, AltTexts: [], IsNative: false, Media: [], Tags: [] },
    };
    const api = createFakeApi([answer, answer, answer]);
    const { messages } = api.client.publishing;

    await messages.create({
      network: 'LinkedIn',
      campaignId: columns.CampaignId,
      message: 'Report',
      tags: [],
    });
    await messages.update(columns.Id, { tags: [] });
    await messages.update(columns.Id, { message: 'Report', tags: undefined });

    expect(api.requests.map(({ body }) => body)).toEqual([
      `network=LinkedIn&campaignId=${columns.CampaignId}&message=Report&tags=`,
      'tags=',
      'message=Report',
    ]);
  });
});
