import { describe, it, expect } from 'vitest';
import { TopicsResource } from '../../../../src/resources/advocacy/topics.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('TopicsResource', () => {
  it('list calls GET /board-topic', async () => {
    const http = createMockHttpClient();
    const topics = new TopicsResource(http);
    const mockResponse = { Result: true, Items: [{ Id: 't1' }], Total: 1 };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await topics.list({ boardId: 'b1' });

    expect(http.get).toHaveBeenCalledWith('/board-topic', { boardId: 'b1' });
    expect(result).toEqual({ Items: [{ Id: 't1' }], Total: 1 });
  });

  it('listAll yields all items', async () => {
    const http = createMockHttpClient();
    const topics = new TopicsResource(http);
    (http.get as any).mockResolvedValueOnce({
      Result: true,
      Items: [{ Id: 't1' }, { Id: 't2' }],
      Total: 2,
    });

    const items = [];
    for await (const item of topics.listAll()) {
      items.push(item);
    }

    expect(items).toHaveLength(2);
  });

  it('delete calls DELETE /board-topic/{id}', async () => {
    const http = createMockHttpClient();
    const topics = new TopicsResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await topics.delete('t1');

    expect(http.delete).toHaveBeenCalledWith('/board-topic/t1');
    expect(result).toBeUndefined();
  });
});

// BoardTopicController.php:78,106 answer jsonResponse('BoardTopic', ...) with Topic::getData():
// BaseObject's Id, Created, Modified, then Topic::_initData (library/Oktopost/Objects/Topic.php:29-40).
const boardTopic = {
  Id: 'TPC000000000001',
  Created: '2026-11-02 08:15:00',
  Modified: '2026-11-02 08:15:00',
  AccountId: '001000000000001',
  BoardId: 'BRD000000000001',
  CreatedBy: '00A000000000001',
  Name: 'Product news',
  Color: '008fd4',
  Texture: '',
  Position: 3,
  LastUsedDate: '2026-11-02 08:15:00',
};

describe('topics at the fetch boundary', () => {
  it('create posts the board and name and returns the BoardTopic', async () => {
    const api = createFakeApi([{ Result: true, BoardTopic: boardTopic }]);

    const topic = await api.client.advocacy.topics.create({
      boardId: 'BRD000000000001',
      name: 'Product news',
    });

    expect(api.requests[0]).toMatchObject({
      method: 'POST',
      url: 'https://api.oktopost.com/v2/board-topic',
      body: 'boardId=BRD000000000001&name=Product+news',
    });
    expect(topic).toEqual(boardTopic);
  });

  it('create returns null when the API adds no topic', async () => {
    // TopicsModule.php:227,271 return [] when the user's role may not create topics, and the
    // controller answers Arrays::first([]), which is null.
    const api = createFakeApi([{ Result: true, BoardTopic: null }]);

    const topic = await api.client.advocacy.topics.create({
      boardId: 'BRD000000000001',
      name: 'Product news',
    });

    expect(topic).toBeNull();
  });

  it('update returns the saved name over the stale one the API answers with', async () => {
    // BoardTopicController.php:62,78 answer with the Topic loaded before TopicsModule.php:274-293
    // loads and saves another instance.
    const api = createFakeApi([{ Result: true, BoardTopic: boardTopic }]);

    const topic = await api.client.advocacy.topics.update('TPC000000000001', {
      name: 'Launches',
    });

    expect(api.requests[0]).toMatchObject({
      method: 'POST',
      url: 'https://api.oktopost.com/v2/board-topic/TPC000000000001',
      body: 'name=Launches',
    });
    expect(topic).toEqual({ ...boardTopic, Name: 'Launches' });
  });
});
