import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('advocacy.boardMessages', () => {
  it('create posts the pin dates, the important flag and the topics, and resolves to undefined', async () => {
    // BoardMessageController::postAction reads startDate, expireDate, important and topicIds from
    // the form body and answers success() (BoardMessageController.php:42-80).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.advocacy.boardMessages.create({
      boardId: 'BRD000000000001',
      messageId: '005000000000001',
      startDate: '2026-12-08 09:00:00',
      expireDate: '2027-06-08 09:00:00',
      important: 1,
      topicIds: 'TPC000000000001,TPC000000000002',
    });

    expect(api.requests).toMatchObject([
      { method: 'POST', url: 'https://api.oktopost.com/v2/board-message' },
    ]);
    expect([...new URLSearchParams(api.requests[0].body)]).toEqual([
      ['boardId', 'BRD000000000001'],
      ['messageId', '005000000000001'],
      ['startDate', '2026-12-08 09:00:00'],
      ['expireDate', '2027-06-08 09:00:00'],
      ['important', '1'],
      ['topicIds', 'TPC000000000001,TPC000000000002'],
    ]);
    expect(result).toBeUndefined();
  });
});
