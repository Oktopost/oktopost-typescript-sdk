import type { Tag } from '../../../src/types/publishing.js';

// A tag, as get, create and update answer it.
export const tag = {
  Id: '0AF000000000001',
  Created: '2026-11-01 09:00:00',
  Modified: '2026-11-01 09:00:00',
  AccountId: '001000000000001',
  Tag: 'Product launch',
  LastUsedDate: '2026-12-01 10:00:00',
} satisfies Tag;

// A row of GET /tag, which has fewer fields.
export const tagRow = {
  Id: tag.Id,
  Created: tag.Created,
  Tag: tag.Tag,
  LastUsedDate: tag.LastUsedDate,
} satisfies Tag;
