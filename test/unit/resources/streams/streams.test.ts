import { describe, it, expect } from 'vitest';
import type { CreateStreamParams } from '../../../../src/types/streams.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

const API = 'https://api.oktopost.com/v2';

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
      {
        streamTabId: '018000000000001',
        credential: '003000000000001',
        type: 'feed',
        user: 'oktopost',
      },
      'streamTabId=018000000000001&credential=003000000000001&type=feed&user=oktopost',
    ],
  ])('posts the profile as credential (%s)', async (_type, params, body) => {
    const api = createFakeApi([{ Result: true, Stream: stream }]);

    const result = await api.client.streams.streams.create(params);

    expect(api.requests).toMatchObject([{ method: 'POST', url: `${API}/stream`, body }]);
    expect(result).toStrictEqual(stream);
  });

  it('rejects the parameters the API refuses', () => {
    const base = { streamTabId: '018000000000001', credential: '003000000000001' };

    const credentialId: CreateStreamParams = {
      streamTabId: 's',
      // @ts-expect-error - the API reads credential (StreamController.php:64), not credentialId
      credentialId: 'c',
      type: 'mention',
    };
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

describe('streams.list at the fetch boundary', () => {
  it('sends the tab and the order and resolves to the page of streams', async () => {
    // StreamController::indexAction answers JsonResponse::query() over QueryStream, whose rows are
    // the same eight keys with Position cast to int (StreamController.php:200-213,
    // QueryStream.php:13-36).
    const streams = [stream, { ...stream, Id: '00F000000000002', Name: 'oktopost', Position: 1 }];
    const api = createFakeApi([{ Result: true, Items: streams, Total: 2 }]);

    const page = await api.client.streams.streams.list({
      streamTabId: '018000000000001',
      _order: 'position,1',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/stream?streamTabId=018000000000001&_order=position%2C1`,
        body: undefined,
      },
    ]);
    expect(page).toStrictEqual({ Items: streams, Total: 2 });
  });
});

describe('streams.updatePosition at the fetch boundary', () => {
  it('posts the position to the stream and resolves to the Stream', async () => {
    // A POST to /stream/:id reaches StreamController::putAction, which reads position and answers
    // the same eight keys as postAction (StreamController.php:230-262).
    const moved = { ...stream, Position: 2 };
    const api = createFakeApi([{ Result: true, Stream: moved }]);

    const result = await api.client.streams.streams.updatePosition(stream.Id, { position: 2 });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/stream/${stream.Id}`, body: 'position=2' },
    ]);
    expect(result).toStrictEqual(moved);
  });
});
