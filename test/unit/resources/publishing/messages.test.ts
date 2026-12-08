import { describe, it, expect } from 'vitest';
import { MessagesResource } from '../../../../src/resources/publishing/messages.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('MessagesResource', () => {
  it('get calls GET /message/{id}', async () => {
    const http = createMockHttpClient();
    const messages = new MessagesResource(http);
    const mockMessage = { Id: 'msg1', Message: 'Hello' };
    (http.get as any).mockResolvedValue({ Result: true, Message: mockMessage });

    const result = await messages.get('msg1');

    expect(http.get).toHaveBeenCalledWith('/message/msg1', undefined);
    expect(result).toEqual(mockMessage);
  });

  it('get passes withTags param', async () => {
    const http = createMockHttpClient();
    const messages = new MessagesResource(http);
    (http.get as any).mockResolvedValue({ Result: true, Message: { Id: 'msg1' } });

    await messages.get('msg1', { withTags: 1 });

    expect(http.get).toHaveBeenCalledWith('/message/msg1', { withTags: 1 });
  });

  it('list calls GET /message with params', async () => {
    const http = createMockHttpClient();
    const messages = new MessagesResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 'msg1', AltTexts: null }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await messages.list({ campaignId: '002abc' });

    expect(http.get).toHaveBeenCalledWith('/message', { campaignId: '002abc' });
    expect(result).toEqual({ ...mockResponse, Items: [{ Id: 'msg1', AltTexts: [] }] });
  });

  it('create calls POST /message', async () => {
    const http = createMockHttpClient();
    const messages = new MessagesResource(http);
    const mockMessage = { Id: 'msg2', Message: 'New' };
    (http.post as any).mockResolvedValue({ Result: true, Message: mockMessage });

    const params = { network: 'Twitter' as const, campaignId: '002abc', message: 'New' };
    const result = await messages.create(params);

    expect(http.post).toHaveBeenCalledWith('/message', params);
    expect(result).toEqual(mockMessage);
  });

  it('update calls POST /message/{id}', async () => {
    const http = createMockHttpClient();
    const messages = new MessagesResource(http);
    const mockMessage = { Id: 'msg1', Message: 'Updated' };
    (http.post as any).mockResolvedValue({ Result: true, Message: mockMessage });

    const result = await messages.update('msg1', { message: 'Updated' });

    expect(http.post).toHaveBeenCalledWith('/message/msg1', { message: 'Updated' });
    expect(result).toEqual(mockMessage);
  });

  it('delete calls DELETE /message/{id}', async () => {
    const http = createMockHttpClient();
    const messages = new MessagesResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await messages.delete('msg1');

    expect(http.delete).toHaveBeenCalledWith('/message/msg1');
    expect(result.Result).toBe(true);
  });
});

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

    expect(api.requests[0].url).toBe(`${API}/message?campaignId=002000000000001`);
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

  it('get keeps the list Message::getData sends', async () => {
    // Message::getData replaces AltTexts with getAltTexts() and adds IsNative (Message.php:570-584).
    const sent = { ...columns, AltTexts: ['A cat'], IsNative: false, Media: [] };
    const api = createFakeApi([{ Result: true, Message: sent }]);

    const message = await api.client.publishing.messages.get(columns.Id);

    expect(message).toEqual(sent);
  });
});
