import type { Tag } from '../../../src/types/publishing.js';

// A tag as GET, POST and POST /tag/:id send it: the whole Oktopost\Objects\Tag\Tag
// (Objects/Tag/Tag.php:22-31) through the mapper or toArray() (TagController.php:75, 93, 111).
// Tags live in the Tag table, whose ids start 0AF (ObjectIds.php:75).
export const tag = {
  Id: '0AF000000000001',
  Created: '2026-11-01 09:00:00',
  Modified: '2026-11-01 09:00:00',
  AccountId: '001000000000001',
  Tag: 'Product launch',
  LastUsedDate: '2026-12-01 10:00:00',
} satisfies Tag;

// A row of GET /tag: the four columns QueryMessageTags selects (QueryMessageTags.php:19-24).
export const tagRow = {
  Id: tag.Id,
  Created: tag.Created,
  Tag: tag.Tag,
  LastUsedDate: tag.LastUsedDate,
} satisfies Tag;
