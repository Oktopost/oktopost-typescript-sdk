import type { Link, LinkListItem, LinkRecord } from '../../../src/types/publishing.js';

// Link::getData(), which POST /link/:id answers (LinkController.php:99): BaseObject's Id, Created and
// Modified (BaseObject.php:55-57), then Link::_initData (Link.php:32-46).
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

// A row of GET /link: the link joined to one profile of its post (l.*, pc.CredentialId,
// QueryLinks.php:20-26).
export const linkRow = { ...linkRecord, CredentialId: '003000000000001' } satisfies LinkListItem;

// The answer of GET /link/:hash (LinkController.php:38-46): the address, the UTM parameters the
// link's tags resolve to (library/okt-core/Source/Link.php:188-205) and the URL with them
// (:263-300).
export const link = {
  Hash: linkRecord.Hash,
  Created: linkRecord.Created,
  LongUrl: linkRecord.LongUrl,
  FinalUrl:
    'https://www.oktopost.com/blog/b2b-social?utm_source=linkedin&utm_medium=social&utm_campaign=product-launch',
  ShortUrl: linkRecord.ShortUrl,
  Params: { utm_source: 'linkedin', utm_medium: 'social', utm_campaign: 'product-launch' },
} satisfies Link;
