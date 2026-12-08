import type { Postlog } from '../../../src/types/publishing.js';

// A send of a post as PostlogMapper maps it (api/lib/Mappers/PostlogMapper.php:26-44), which every
// postlog in an answer goes through (PostlogController.php:21-33, PostController.php:574-578).
export const postlog = {
  Id: '007000000000001',
  PostId: '004000000000001',
  CampaignId: '002000000000001',
  MessageId: '005000000000001',
  CredentialId: '003000000000001',
  LinkId: '008000000000001',
  LinkIds: ['008000000000001'],
  Created: '2026-12-01 10:00:00',
  Modified: '2026-12-01 10:00:04',
  Status: 'success',
  Network: 'LinkedIn',
  RemoteId: 'urn:li:share:7200000000000000001',
  RemoteUrl: 'https://www.linkedin.com/feed/update/urn:li:share:7200000000000000001',
  Error: '',
} satisfies Postlog;

// The send of the same post to its second profile, which failed.
export const failedPostlog = {
  ...postlog,
  Id: '007000000000002',
  CredentialId: '003000000000002',
  LinkId: '',
  LinkIds: [],
  Status: 'error',
  RemoteId: '',
  RemoteUrl: '',
  Error: 'The access token expired',
} satisfies Postlog;
