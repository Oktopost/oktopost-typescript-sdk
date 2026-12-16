import { describe, it, expect } from 'vitest';
import type { CommentListParams } from '../../../../src/types/inbox.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { id } from '../../../helpers/id.js';

const API = 'https://api.oktopost.com/v2/comments';

function comment(n: number, date: string) {
  return {
    ProfileName: 'Jane Doe',
    Date: date,
    CommentText: `Comment ${n}`,
    CommentId: id('0so', n),
    ActivityId: id('act', n),
    Network: 'LinkedIn',
    PostlogId: '007000000000001',
  };
}

const newer = [comment(3, '2026-12-03 10:00:00'), comment(2, '2026-12-02 10:00:00')];
const older = [comment(1, '2026-12-01 10:00:00')];

// The API pages the comments of a post only for X, and sends the replies in no set order.
function reply(n: number, date: string) {
  return {
    ProfileName: 'Jane Doe',
    Date: date,
    CommentText: `Reply ${n}`,
    CommentId: id('0st', n),
    ActivityId: id('act', n),
    Network: 'Twitter',
    PostlogId: '007000000000002',
  };
}

const firstReplies = [reply(3, '2026-12-02 10:00:00'), reply(4, '2026-12-03 10:00:00')];
const olderReplies = [reply(1, '2026-12-01 09:00:00'), reply(2, '2026-12-01 10:00:00')];

describe('comments at the fetch boundary', () => {
  it('list reads the account feed, then the page before its oldest comment', async () => {
    const api = createFakeApi([
      { Result: true, Data: newer },
      { Result: true, Data: older },
      { Result: true, Data: [] },
    ]);

    const first = await api.client.inbox.comments.list({ network: 'LinkedIn' });
    const second = await api.client.inbox.comments.list({
      network: 'LinkedIn',
      beforeDate: newer[1].Date,
      beforeActivityId: newer[1].ActivityId,
    });
    const last = await api.client.inbox.comments.list({
      network: 'LinkedIn',
      beforeDate: older[0].Date,
      beforeActivityId: older[0].ActivityId,
    });

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      `GET ${API}?network=LinkedIn`,
      `GET ${API}?network=LinkedIn&beforeDate=2026-12-02+10%3A00%3A00&beforeActivityId=act000000000002`,
      `GET ${API}?network=LinkedIn&beforeDate=2026-12-01+10%3A00%3A00&beforeActivityId=act000000000001`,
    ]);
    expect([first, second, last]).toEqual([newer, older, []]);
  });

  it('listByPostlog reads an X post from the path, then the replies before its oldest one', async () => {
    const api = createFakeApi([
      { Result: true, Data: firstReplies },
      { Result: true, Data: olderReplies },
      { Result: true, Data: [] },
    ]);

    const first = await api.client.inbox.comments.listByPostlog('007000000000002');
    const second = await api.client.inbox.comments.listByPostlog('007000000000002', {
      beforeDate: firstReplies[0].Date,
      beforeCommentId: firstReplies[0].CommentId,
    });
    const last = await api.client.inbox.comments.listByPostlog('007000000000002', {
      beforeDate: olderReplies[0].Date,
      beforeCommentId: olderReplies[0].CommentId,
    });

    expect(api.requests.map((r) => `${r.method} ${r.url}`)).toEqual([
      `GET ${API}/007000000000002`,
      `GET ${API}/007000000000002?beforeDate=2026-12-02+10%3A00%3A00&beforeCommentId=0st000000000003`,
      `GET ${API}/007000000000002?beforeDate=2026-12-01+09%3A00%3A00&beforeCommentId=0st000000000001`,
    ]);
    expect([first, second, last]).toEqual([firstReplies, olderReplies, []]);
  });

  it('rejects the parameters the API ignores', () => {
    // @ts-expect-error - the API ignores postlogId here
    const byPostlog: CommentListParams = { postlogId: '007000000000001' };
    // @ts-expect-error - the API ignores beforeDate without beforeActivityId
    const halfCursor: CommentListParams = { beforeDate: '2026-12-02 10:00:00' };

    void [byPostlog, halfCursor];
  });
});
