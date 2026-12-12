import type { Link, LinkListItem, LinkRecord } from '../../../src/types/publishing.js';

// A link, as POST /link/:id answers it.
export const linkRecord = {
  Id: '008000000000001',
  Created: '2026-10-12 14:03:11',
  Modified: '2026-12-07 09:41:52',
  AccountId: '001000000000001',
  CampaignId: '002000000000001',
  MessageId: '005000000000001',
  PostId: '004000000000001',
  PostlogId: '007000000000001',
  CommentId: '',
  CommentLogId: '',
  Hash: 'aB3xY9',
  LongUrl: 'https://www.oktopost.com/blog/b2b-social',
  ShortUrl: 'https://okt.to/aB3xY9',
  Clicks: 42,
  Converts: 3,
} satisfies LinkRecord;

// A row of GET /link: the link with one social profile of its post.
export const linkRow = { ...linkRecord, CredentialId: '003000000000001' } satisfies LinkListItem;

// What GET /link/:hash answers. FinalUrl is LongUrl with Params added.
export const link = {
  Hash: linkRecord.Hash,
  Created: linkRecord.Created,
  LongUrl: linkRecord.LongUrl,
  FinalUrl:
    'https://www.oktopost.com/blog/b2b-social?utm_source=linkedin&utm_medium=social&utm_campaign=product-launch',
  ShortUrl: linkRecord.ShortUrl,
  Params: { utm_source: 'linkedin', utm_medium: 'social', utm_campaign: 'product-launch' },
} satisfies Link;
