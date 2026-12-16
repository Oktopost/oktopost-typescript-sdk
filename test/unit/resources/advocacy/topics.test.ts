import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { BOARD, topicRow } from '../../../fixtures/advocacy/rows.js';

const API = 'https://api.oktopost.com/v2';

const boardTopic = {
  Id: 'TPC000000000001',
  Created: '2026-11-02 08:15:00',
  Modified: '2026-11-02 08:15:00',
  AccountId: '001000000000001',
  BoardId: BOARD,
  CreatedBy: '00A000000000001',
  Name: 'Product news',
  Color: '008fd4',
  Texture: '',
  Position: 3,
  LastUsedDate: '2026-11-02 08:15:00',
};

describe('advocacy.topics', () => {
  it('list sends the board and the search, and resolves to the page of topics', async () => {
    const topics = [topicRow(1), { ...topicRow(2), CustomFields: [] }];
    const api = createFakeApi([{ Result: true, Items: topics, Total: 2 }]);

    const page = await api.client.advocacy.topics.list({ boardId: BOARD, q: 'Product' });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/board-topic?boardId=${BOARD}&q=Product`, body: undefined },
    ]);
    expect(page).toEqual({ Items: topics, Total: 2 });
  });

  it('create posts the board and name and returns the BoardTopic', async () => {
    const api = createFakeApi([{ Result: true, BoardTopic: boardTopic }]);

    const topic = await api.client.advocacy.topics.create({ boardId: BOARD, name: 'Product news' });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/board-topic`,
        body: `boardId=${BOARD}&name=Product+news`,
      },
    ]);
    expect(topic).toEqual(boardTopic);
  });

  it('create returns null when the API adds no topic', async () => {
    // The API adds none when the API user may not create topics.
    const api = createFakeApi([{ Result: true, BoardTopic: null }]);

    const topic = await api.client.advocacy.topics.create({ boardId: BOARD, name: 'Product news' });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/board-topic`,
        body: `boardId=${BOARD}&name=Product+news`,
      },
    ]);
    expect(topic).toBeNull();
  });

  it('update returns the topic the API answers with, under its new name', async () => {
    const api = createFakeApi([{ Result: true, BoardTopic: boardTopic }]);

    const params = { name: 'Launches' };
    const pending = api.client.advocacy.topics.update('TPC000000000001', params);
    params.name = 'Unsent';
    const topic = await pending;

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/board-topic/TPC000000000001`, body: 'name=Launches' },
    ]);
    expect(topic).toEqual({ ...boardTopic, Name: 'Launches' });
  });
});
