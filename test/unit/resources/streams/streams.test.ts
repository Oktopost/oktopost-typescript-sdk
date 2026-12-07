import { describe, it, expect } from 'vitest';
import type { CreateStreamParams } from '../../../../src/types/streams.js';
import { StreamsResource } from '../../../../src/resources/streams/streams.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('StreamsResource', () => {
  it('list calls GET /stream and returns Items', async () => {
    const http = createMockHttpClient();
    const streams = new StreamsResource(http);
    const mockItems = [{ Id: 's1', Name: 'Stream 1' }];
    (http.get as any).mockResolvedValue({ Result: true, Items: mockItems });

    const result = await streams.list({ position: 0 });

    expect(http.get).toHaveBeenCalledWith('/stream', { position: 0 });
    expect(result).toEqual(mockItems);
  });

  it('updatePosition calls POST /stream/{id}', async () => {
    const http = createMockHttpClient();
    const streams = new StreamsResource(http);
    const mockStream = { Id: 's1', Position: 2 };
    (http.post as any).mockResolvedValue({ Result: true, Stream: mockStream });

    const result = await streams.updatePosition('s1', { position: 2 });

    expect(http.post).toHaveBeenCalledWith('/stream/s1', { position: 2 });
    expect(result).toEqual(mockStream);
  });

  it('delete calls DELETE /stream/{id}', async () => {
    const http = createMockHttpClient();
    const streams = new StreamsResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await streams.delete('s1');

    expect(http.delete).toHaveBeenCalledWith('/stream/s1');
    expect(result.Result).toBe(true);
  });
});

// StreamController.php:302-312: postAction answers json('Stream', [...]) with these eight keys; Type is
// the system type MonitorType::mapToValidSystemMonitorType returns (MonitorType.php:36-72).
const stream = {
  Id: '00F000000000001',
  Created: '2026-12-07 09:30:00',
  Name: 'Mentions',
  Network: 'Twitter',
  Type: 'tw.mention',
  StreamTabId: '018000000000001',
  CredentialId: '003000000000001',
  Position: 0,
};

describe('streams.create at the fetch boundary', () => {
  it.each<[string, CreateStreamParams, string]>([
    [
      'mention',
      { streamTabId: '018000000000001', credential: '003000000000001', type: 'mention' },
      'streamTabId=018000000000001&credential=003000000000001&type=mention',
    ],
    [
      'keyword',
      {
        streamTabId: '018000000000001',
        credential: '003000000000001',
        type: 'keyword',
        keyword: '#b2b',
        position: 2,
      },
      'streamTabId=018000000000001&credential=003000000000001&type=keyword&keyword=%23b2b&position=2',
    ],
    [
      'feed',
      { streamTabId: '018000000000001', credential: '003000000000001', type: 'feed', user: 'oktopost' },
      'streamTabId=018000000000001&credential=003000000000001&type=feed&user=oktopost',
    ],
  ])('posts the profile as credential (%s)', async (_type, params, body) => {
    const api = createFakeApi([{ Result: true, Stream: stream }]);

    const result = await api.client.streams.streams.create(params);

    expect(api.requests).toHaveLength(1);
    expect(api.requests[0]).toMatchObject({
      method: 'POST',
      url: 'https://api.oktopost.com/v2/stream',
      body,
    });
    expect(result).toEqual(stream);
  });

  it('rejects the parameters the API refuses', () => {
    const base = { streamTabId: '018000000000001', credential: '003000000000001' };

    // @ts-expect-error - the API reads credential (StreamController.php:64), not credentialId
    const credentialId: CreateStreamParams = { streamTabId: 's', credentialId: 'c', type: 'mention' };
    // @ts-expect-error - a keyword stream fails without keyword (StreamController.php:102-109)
    const noKeyword: CreateStreamParams = { ...base, type: 'keyword' };
    // @ts-expect-error - a feed stream needs the X handle it follows (StreamController.php:285-289)
    const noUser: CreateStreamParams = { ...base, type: 'feed' };
    // @ts-expect-error - user fails on any type but feed (StreamController.php:86-89)
    const userOnMention: CreateStreamParams = { ...base, type: 'mention', user: 'oktopost' };
    // @ts-expect-error - not a type the API accepts on any network (MonitorType.php:36-58)
    const unknownType: CreateStreamParams = { ...base, type: 'list' };

    void [credentialId, noKeyword, noUser, userOnMention, unknownType];
  });
});
