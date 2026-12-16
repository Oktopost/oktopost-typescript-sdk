// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
// `_order` per list. Most lists take several keys joined by `|` and answer 400 for a key they do
// not sort by, so their types take the list's own keys with a direction, up to three of them. The
// other lists take one key.
import type { ConversionTagListParams, UserListParams } from '../../src/types/account.js';
import type { AdvocateListParams } from '../../src/types/advocacy.js';
import type {
  ClickListParams,
  DashboardListParams,
  ExportListParams,
} from '../../src/types/analytics.js';
import type { WebhookConfigListParams, WebhookLogListParams } from '../../src/types/events.js';
import type { CannedResponseListParams, ConversationTagListParams } from '../../src/types/inbox.js';
import type {
  CampaignListParams,
  LinkListParams,
  MediaListParams,
  MessageListAllParams,
  MessageListParams,
  PostListParams,
  TagListParams,
  UploadListParams,
} from '../../src/types/publishing.js';

// _order of the lists that take several keys
// Users: name or email
{
  const order: UserListParams = { _order: 'name,1|email,0' };
  // @ts-expect-error - not an order key of the users list
  const created: UserListParams = { _order: 'created,0' };

  void [order, created];
}

// Campaigns: created, clicks, converts, comments, name, status or q
{
  const order: CampaignListParams = { _order: 'status,1|name,1' };
  const byQuery: CampaignListParams = { _order: 'q' };
  // @ts-expect-error - not an order key of the campaigns list
  const modified: CampaignListParams = { _order: 'modified,0' };

  void [order, byQuery, modified];
}

// Messages: m.date or m.network
{
  const order: MessageListParams = {
    campaignId: '002000000000001',
    _order: 'm.network,1|m.date,0',
  };
  const all: MessageListAllParams = { ids: '005000000000001', _order: 'm.date,0' };
  // @ts-expect-error - created,0, the default of other lists, answers 400 here
  const created: MessageListParams = { campaignId: '002000000000001', _order: 'created,0' };

  void [order, all, created];
}

// Posts: created, modified or startDateTime
{
  const order: PostListParams = { _order: 'startDateTime,0|created,0' };
  // @ts-expect-error - not an order key of the posts list
  const status: PostListParams = { _order: 'status' };

  void [order, status];
}

// Tags: id, tag, created or lastUsed
{
  const order: TagListParams = { _order: 'lastUsed,0|tag,1' };
  // @ts-expect-error - q is a filter, not an order key
  const byQuery: TagListParams = { _order: 'q' };

  void [order, byQuery];
}

// Links: created only
{
  const order: LinkListParams = { _order: 'created,1' };
  // @ts-expect-error - not an order key of the links list
  const clicks: LinkListParams = { _order: 'clicks,0' };

  void [order, clicks];
}

// Clicks: created, campaignName, credentialName or convertedDate
{
  const order: ClickListParams = { _order: 'campaignName,1|created,0' };
  // @ts-expect-error - not an order key of the clicks list
  const network: ClickListParams = { _order: 'network' };

  void [order, network];
}

// Exports: type, displayType, status, dest, last or freq
{
  const order: ExportListParams = { _order: 'status,1|last,0' };
  // @ts-expect-error - not an order key of the exports list
  const name: ExportListParams = { _order: 'name,1' };

  void [order, name];
}

// Webhooks: name, description, lastExecutionDate, isEnabled, created or modified
{
  const order: WebhookConfigListParams = { _order: 'isEnabled,0|name,1' };
  // @ts-expect-error - not an order key of the webhooks list
  const url: WebhookConfigListParams = { _order: 'url' };

  void [order, url];
}

// Three keys on each of these lists. A fourth is valid for the API too, but four keys of the
// campaigns list are 194,481 strings, past the 100,000 members TypeScript allows in a union.
{
  const orders = [
    { _order: 'name,1|email,1|name,0' } satisfies UserListParams,
    { _order: 'status,1|tag,1|value,0' } satisfies ConversionTagListParams,
    { _order: 'status,1|name,1|created,0' } satisfies CampaignListParams,
    {
      campaignId: '002000000000001',
      _order: 'm.network,1|m.date,0|m.network,0',
    } satisfies MessageListParams,
    { _order: 'startDateTime,0|modified,0|created,0' } satisfies PostListParams,
    { _order: 'lastUsed,0|tag,1|id,1' } satisfies TagListParams,
    { _order: 'campaignName,1|credentialName,1|created,0' } satisfies ClickListParams,
    { _order: 'status,1|freq,1|last,0' } satisfies ExportListParams,
    { _order: 'isEnabled,0|name,1|created,0' } satisfies WebhookConfigListParams,
    { _order: 'responseCode,1|created,0|id,0' } satisfies WebhookLogListParams,
    { _order: 'tag,1|created,0|tag,0' } satisfies ConversationTagListParams,
  ];
  // @ts-expect-error - the third key is checked like the others
  const unknownThird: CampaignListParams = { _order: 'status,1|name,1|modified,0' };
  // @ts-expect-error - the type stops at three keys
  const fourKeys: CampaignListParams = { _order: 'status,1|name,1|created,0|clicks,0' };

  void [orders, unknownThird, fourKeys];
}

// _order of the lists that take one key
// Advocates: one key
{
  const order: AdvocateListParams = { _order: 'lastseen,0' };
  // @ts-expect-error - a custom field is not an order key
  const byField: AdvocateListParams = { boardId: 'BRD000000000001', _order: '0CF000000000001,1' };
  // @ts-expect-error - one key only
  const twoKeys: AdvocateListParams = { _order: 'name,1|email,1' };

  void [order, byField, twoKeys];
}

// Dashboards: one key
{
  const order: DashboardListParams = { _order: 'createdOn,1' };
  // @ts-expect-error - the creation key is createdOn; with any other key favourites come first
  const created: DashboardListParams = { _order: 'created' };

  void [order, created];
}

// Canned responses: one key
{
  const order: CannedResponseListParams = { _order: 'updated,1' };
  // @ts-expect-error - one key only
  const twoKeys: CannedResponseListParams = { _order: 'name,1|created,0' };

  void [order, twoKeys];
}

// Media and uploads have none: the API always lists them in one order
{
  // @ts-expect-error - the media list ignores _order
  const media: MediaListParams = { _order: 'created,1' };
  // @ts-expect-error - the upload list ignores _order
  const uploads: UploadListParams = { _order: 'created,1' };

  void [media, uploads];
}
