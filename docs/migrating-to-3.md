# Migrating to 3.0.0

This guide takes code that uses `oktopost` 2.0.0 or 1.x to 3.0.0. It is organised by what you have to look for in your code. The [changelog](../CHANGELOG.md) lists the same changes release by release, with the new features and fixes.

1. On 1.x, read [Coming from 1.x](#coming-from-1x) first: it covers the 2.0.0 changes you need as well.
2. Install 3.0.0. It needs Node.js 24.22.3 or later, as 2.0.0 did.
3. Run the TypeScript compiler over your code and your tests. It finds the names, results, parameters and fields that changed; the sections below say what to write instead.
4. Go through [What the compiler does not show](#what-the-compiler-does-not-show). In a JavaScript project, read every section: nothing finds these places for you.
5. Run your tests, with [Tests](#tests) at hand: most test suites that fake `fetch` or build SDK errors need a change.

A snippet that starts with `// Before` is code for the older version. Every other snippet compiles with 3.0.0.

## What the compiler does not show

These calls compile as before and behave differently.

| What changed                                                                                                         | Section                                                             |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| A request that gets no response throws an `OktopostConnectionError`, an `OktopostError`, with another message        | [Connection failures](#connection-failures)                         |
| A 401 is also `instanceof OktopostApiError`                                                                          | [The order of `instanceof` checks](#the-order-of-instanceof-checks) |
| The API's plan limit, which it answers with a 400, is an `OktopostRateLimitError`                                    | [Rate limits](#rate-limits)                                         |
| Error messages are the API's own text, and empty `errors` and `codes` are `undefined`                                | [Messages, `errors` and `codes`](#messages-errors-and-codes)        |
| An error page from a proxy or load balancer, such as an HTML 502, is an `OktopostApiError`                           | [Error pages and redirects](#error-pages-and-redirects)             |
| A redirect is not followed: it is an `OktopostApiError`                                                              | [Error pages and redirects](#error-pages-and-redirects)             |
| A POST, PUT or DELETE is not sent again after a 5xx                                                                  | [Writes after a 5xx](#writes-after-a-5xx)                           |
| The clients of one account wait for each other, and `timeout` does not count that wait                               | [The shared throttle](#the-shared-throttle)                         |
| The constructor refuses options that 2.0.0 accepted, such as `timeout: 0` or a plain `http` `baseUrl`                | [Client options](#client-options)                                   |
| An empty or `undefined` id, a `Date` or a `Map` as a parameter, and a path without `/` throw before anything is sent | [Values the SDK refuses to send](#values-the-sdk-refuses-to-send)   |
| A boolean parameter is sent as `1` or `0`                                                                            | [Booleans in a request](#booleans-in-a-request)                     |
| `tags: []` on a message or a story means no tags; only JavaScript code could send it before                          | [Method by method](#method-by-method)                               |
| `getHttpClient().put()` and `delete()` send their parameters on the query string                                     | [Calls through `getHttpClient()`](#calls-through-gethttpclient)     |
| `onRequest` gets no `Authorization` header; `onResponse` is called for every status, with its own copy of the body   | [Hooks](#hooks)                                                     |
| A response without the key a method reads throws, instead of resolving to `undefined`, `[]` or `{}`                  | [A key missing from a response](#a-key-missing-from-a-response)     |
| `verifyWebhookSignature()` throws for an empty secret and returns `false` for an uppercase signature                 | [Webhook deliveries](#webhook-deliveries)                           |
| Four methods whose calls failed or changed nothing now do what they say                                              | [Calls that had no effect](#calls-that-had-no-effect)               |
| Folders with `orderDir: 'desc'`, `leads.activities.listAll()` and `account.teams.listAll()` list other items         | [Lists that return other items](#lists-that-return-other-items)     |
| `Post.Credentials` is a list: `!post.Credentials` is never true, and `length` counts ids                             | [Post profiles are a list](#post-profiles-are-a-list)               |
| `media.uploads.list({ source })` takes the URL as the upload was created with it                                     | [Parameters](#parameters)                                           |

## Coming from 1.x

Everything in this section changed in 2.0.0 and holds in 3.0.0, except where it says otherwise. Read the rest of the guide as well: its "before" code is for 2.0.0, and 1.x code looks the same unless this section says so.

**Node.js.** 1.x asked for Node.js 20 or later (18 or later in 1.0.0 and 1.0.1); 2.0.0 and later need 24.22.3 or later.

**A faked `fetch` must return a body that `text()` reads.** 1.x read a response with `json()`. The client now reads it with `text()`, and reads `status`. If you supply `headers`, provide `get()` and, for `onResponse`, `entries()`. The hook receives an empty object when headers are absent. A stub object without a numeric `status`, or without a `text()` that resolves to a string, fails with `OktopostConfigError`, "The fetch that sent GET /me must resolve to a Response …". Return a real `Response`, and a new one for each call, since a body can be read once:

```ts before
// Before
const fetch = vi.fn().mockResolvedValue({
  ok: true,
  status: 200,
  json: async () => ({ Result: true, Items: [], Total: 0 }),
});
```

```ts
const fakeFetch: typeof fetch = async () => Response.json({ Result: true, Items: [], Total: 0 });
const client = new Oktopost({ accountId: 'id', apiKey: 'key', fetch: fakeFetch });
```

**An `AbortError` from your own `fetch` is not a timeout.** 1.x turned a `DOMException` named `AbortError` that a `fetch` threw into an `OktopostTimeoutError`. Now only the client's own timeout gives `OktopostTimeoutError`. 2.0.0 passed the other ones on as they were, and 3.0.0 wraps them in `OktopostConnectionError`, with the original as `cause`. A test that faked a timeout by rejecting with an `AbortError` should let the client time out: a `fetch` that never settles, and a short `timeout`:

```ts before
// Before
const fetch = vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError'));
const client = new Oktopost({ accountId: 'id', apiKey: 'key', fetch });
await expect(client.me()).rejects.toBeInstanceOf(OktopostTimeoutError);
```

```ts
const client = new Oktopost({
  accountId: 'id',
  apiKey: 'key',
  maxRetries: 0,
  timeout: 10,
  fetch: () => new Promise(() => {}),
});
const error: unknown = await client.me().catch((err: unknown) => err); // an OktopostTimeoutError
```

Code that aborts its own `fetch` to cancel a call can pass `{ signal }` to the method instead, and gets an `OktopostAbortError`.

**Rate limits are not waited out.** 1.x waited 15 minutes before each retry of a 429. The client now waits only for a `Retry-After` of at most `maxRateLimitWaitMs` (60 s by default), and otherwise throws `OktopostRateLimitError` at once. The API sends no `Retry-After` with its limits, so a job that relied on the 15-minute wait has to schedule its own (see [Rate limits](#rate-limits)).

**`OktopostRateLimitError` extends `OktopostApiError`.** Check `OktopostRateLimitError` first, or rate limits take the branch of `OktopostApiError`. Its message is the API's text instead of "Rate limit exceeded".

**Fewer requests are sent again.** 1.x retried every failure but a 4xx, whatever the method. These are now thrown at once:

- a 2xx that says `Result: false` or whose body is not JSON;
- a POST, PUT or DELETE that got no answer, unless the connection was never opened;
- an error that your `onRequest` or `onResponse` hook throws, which arrives as an `OktopostHookError` with yours as its `cause`.

**`timeout` covers the body too.** 1.x stopped the clock at the response headers. A download that is slow rather than stuck may need a longer `timeout`. A body that cannot be read for another reason gives `OktopostResponseBodyError`.

**A body that is a JSON `null`, number, string or boolean throws `OktopostError`.** 1.x returned it as the result, or threw a `TypeError` for `null`.

**Bulk jobs run faster.** 1.x held calls made one after another to 51 a minute. The client now sends up to 102 in 6 seconds, about 17 a second on average, so a long job is more likely to reach one of the API's limits: handle `OktopostRateLimitError`.

**If you are on 1.0.7 or earlier**, two more changes came with 1.0.8: `advocacy.stories.create()` and `update()` resolve to the story instead of the raw response, and `Story.Title` may be `null`. 1.0.4 had removed `client.integrations`; `client.account.integrations` covers the integrations API since 3.0.0.

## Names and imports

### The package root exports the client and its errors

Look for imports of `BaseHttpClient`, `BaseResource`, `HttpClientConfig`, and of classes whose names end in `Namespace` or `Resource`.

The root exports these values only: `Oktopost`, the error classes and `SDK_VERSION`. The namespace classes, the resource classes and `BaseHttpClient` are types: name them in your own signatures and get the instance from a client. `BaseResource` and `HttpClientConfig` are gone. Building a resource by hand, `instanceof` and `extends` tied your code to how the SDK is put together inside, which a patch may change.

```ts before
// Before
import { BaseHttpClient, BaseResource, CampaignsResource } from 'oktopost';

const http = new BaseHttpClient({
  baseUrl: 'https://api.oktopost.com/v2',
  accountId: 'your-account-id',
  apiKey: 'your-api-key',
  timeout: 30_000,
  maxRetries: 3,
});
const campaigns = new CampaignsResource(http);

class ReportsResource extends BaseResource {
  async get(id: string): Promise<{ Report: unknown }> {
    return this.httpClient.get(`/report/${id}`);
  }
}
```

```ts
import type { BaseHttpClient, CampaignsResource } from 'oktopost';

const http: BaseHttpClient = client.getHttpClient();
const campaigns: CampaignsResource = client.publishing.campaigns;

async function getReport(id: string): Promise<{ Report: unknown }> {
  return http.get(`/report/${encodeURIComponent(id)}`);
}
```

### `collectAll()` is `Array.fromAsync()`

```ts before
// Before
import { collectAll } from 'oktopost';

const campaigns = await collectAll(client.publishing.campaigns.listAll());
```

```ts
const campaigns = await Array.fromAsync(client.publishing.campaigns.listAll());
```

The language has it since Node.js 22. TypeScript declares it in the `esnext.array` lib: add it to `lib` in `tsconfig.json` (`"lib": ["es2022", "esnext.array"]`) if yours does not include it.

### Media and uploads are under `client.media`

`client.publishing.media` and `client.publishing.uploads` were deprecated aliases.

```ts before
// Before
await client.publishing.media.list();
await client.publishing.uploads.create({ source, mimeType: 'image/png' });
```

```ts
await client.media.media.list();
await client.media.uploads.create({
  source: 'https://example.com/image.png',
  mimeType: 'image/png',
});
```

### `add()` and `remove()` are `create()` and `delete()`

On `account.teamEntities` and `advocacy.boardMessages`, as on every other resource, with the same arguments:

```ts before
// Before
await client.account.teamEntities.add(campaignId, { teamIds });
await client.advocacy.boardMessages.remove({ boardId, messageId });
```

```ts
await client.account.teamEntities.create('002000000000001', { teamIds: '025000000000001' });
await client.advocacy.boardMessages.delete({
  boardId: 'BRD000000000001',
  messageId: '005000000000001',
});
```

### Types that were renamed or removed

| 2.0.0                                               | 3.0.0                                                                              |
| --------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `PaginatedApiResponse<T>`                           | `Page<T>`, without `Result`                                                        |
| `BaseApiResponse`, `SingleApiResponse`              | none: a method resolves to the item, or to `void` ([Results](#results))            |
| `ConversationListResponse`                          | `Page<Conversation>`                                                               |
| `ConversationTimelineEntry`                         | `ConversationNote` from `addNote()`, `ConversationTimeline` from `getTimeline()`   |
| `AddTeamEntitiesParams`, `RemoveTeamEntitiesParams` | `CreateTeamEntitiesParams`, `DeleteTeamEntitiesParams`                             |
| `AddBoardMessageParams`, `RemoveBoardMessageParams` | `CreateBoardMessageParams`, `DeleteBoardMessageParams`                             |
| `WebhookEvent`, from `oktopost/webhooks`            | none: a delivery is a list of payloads ([Webhook deliveries](#webhook-deliveries)) |

`AdvocateListParams`, `CommentListParams`, `CreateStreamParams`, `DashboardWidget`, `MessageListParams` and `WorkflowItem` are type aliases now, since each describes alternatives. `interface … extends` does not take them; use an intersection:

```ts before
// Before
interface TaggedMessages extends MessageListParams {
  label: string;
}
```

```ts
import type { MessageListParams } from 'oktopost';

type TaggedMessages = MessageListParams & { label: string };
```

## Results

A failed call throws, so the `Result: true` that 2.0.0 handed back said nothing. No method returns the API's envelope any more. The changelog has a [table of every method whose result changed](../CHANGELOG.md#results-and-names-method-by-method).

### Deletes and actions resolve to `void`

Look for `.Result`.

```ts before
// Before
const response = await client.publishing.campaigns.delete(campaignId);
if (!response.Result) {
  throw new Error('Not deleted');
}
```

```ts
await client.publishing.campaigns.delete('002000000000001'); // throws when it fails
```

This goes for every `delete()` except `account.socialProfiles.delete()`, and for `account.teamEntities.create()`, `advocacy.boardMessages.create()`, `inbox.conversations.reply()`, `updateStatus()` and `createSalesforceCase()`, `inbox.conversationTags.update()` and `leads.links.replace()`.

Two calls have a result of their own now. `approvals.workflowItemNotes.create()` resolves to the `WorkflowItemNote`. `account.socialProfiles.delete()` resolves to the `SocialProfile` as the API left it: its `Status` is not `deleted` when an ad account or an advocate still uses the profile.

`me()`, `approvals.workflows.get()`, `approvals.workflowSteps.get()`, `approvals.workflowItems.list()`, `approvals.workflowItemNotes.list()` and `analytics.dashboards.getReportData()` resolve to what they did, without `Result`. Only `client.getHttpClient()` still gives you the body as the API sent it.

### Lists resolve to `Page<T>`

`Items` and `Total` are where they were; only the type has another name, and `Result` is gone. Three lists look different:

```ts before
// Before
const { Exports } = await client.analytics.exports.list();
const streams = await client.streams.streams.list();
const { Total } = await client.leads.activities.list({ leadId });
```

```ts
const { Items: exports } = await client.analytics.exports.list();
const { Items: streams } = await client.streams.streams.list();
const { Items: activities, Next } = await client.leads.activities.list({
  leadId: '00D000000000001',
});
```

A list the API sends without a total, such as `approvals.workflows.list()`, is still an array. `leads.activities.list()` never had a total either: the API pages that list by `Next`. Pass it back as `next`, or use `listAll()`.

### Methods that resolve to something else

These methods had a type that did not match the API's answer, and several resolved to `undefined` or threw on every call:

| Method                                           | 2.0.0                                     | 3.0.0                                                                                                                                                     |
| ------------------------------------------------ | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `advocacy.advocates.invite()`, `bulkInvite()`    | with `Result`                             | `{ Users }` from `invite()`, which no longer has `Errors`; `{ Users, Errors }` from `bulkInvite()`, where `Errors` is `[]` when no entry was refused      |
| `advocacy.stories.get()`, `create()`, `update()` | `Story` with lists                        | `Story` with maps: see [Stories](#stories)                                                                                                                |
| `advocacy.stories.list()`, `listAll()`           | `Story`                                   | `StoryListItem`, with the lists `Story` had                                                                                                               |
| `advocacy.topics.create()`                       | `undefined`, typed `Topic`                | `BoardTopic`, or `null` when the API user's role may not create topics                                                                                    |
| `advocacy.topics.update()`                       | `undefined`, typed `Topic`                | `BoardTopic`; its `Modified` is the time of the change before this one                                                                                    |
| `approvals.workflowItems.approve()`, `reject()`  | `WorkflowItem`                            | `WorkflowItem \| undefined`: the API sends no item for a post that no longer waits for this user's approval                                               |
| `approvals.workflows.get()`                      | `Workflow`                                | `WorkflowDetail`, whose `Status` may also be `deleted`                                                                                                    |
| `events.webhooks.list()`, `listAll()`            | `WebhookConfig`                           | `WebhookConfigListItem`                                                                                                                                   |
| `inbox.conversations.addNote()`                  | `ConversationTimelineEntry`               | `ConversationNote`                                                                                                                                        |
| `inbox.conversations.getTimeline()`              | `ConversationTimelineEntry[]`             | `ConversationTimeline`, `{ Content, AuditTrail }`                                                                                                         |
| `media.uploads.validateVideo()`                  | threw a 400 while the video was processed | `null` while the video is processed                                                                                                                       |
| `publishing.calendar.customEvents.list()`        | `Items` was an object, typed as an array  | `Items` is an array, in the API's order                                                                                                                   |
| `publishing.campaigns.create()`                  | `Campaign`                                | `CreatedCampaign`: counters are `''` and `StartDate` is in Unix seconds, as the API answers before it stores the campaign; `get()` returns the stored one |
| `publishing.links.update()`                      | threw on every call                       | `LinkRecord`                                                                                                                                              |
| `publishing.messages.list()`, `listAll()`        | `Message`                                 | `MessageListItem`, without `Media`, which the list never sent                                                                                             |

Handle the new `null` and `undefined`:

```ts
const topic = await client.advocacy.topics.create({ boardId: 'BRD000000000001', name: 'News' });
if (topic === null) {
  throw new Error('This API user may not create topics');
}

const checks = await client.media.uploads.validateVideo('026000000000001');
if (checks === null) {
  console.log('Still being processed: ask again later');
}

const item = await client.approvals.workflowItems.approve('004000000000001');
console.log(item?.Status ?? 'Approved by this user; the post may still wait for others');
```

### A key missing from a response

When a successful response lacks the key a method reads, or has `null` under it, the method throws an `OktopostError` that names the request and the key. 2.0.0 resolved to `undefined` or `null`; `publishing.postLog.listByPost()` to `[]`, `media.uploads.validateVideo()` to `{}`, and `listAll()` ended the list or skipped the page. `me()` throws the same way for an answer without `User` or `Account`. `advocacy.boards.get()` throws an `OktopostError` for an inactive board, where 2.0.0 could resolve to `null`.

A `list()` that resolves to a `Page` throws the same way when `Items` is missing or is not a list, and when `Total` is missing. 2.0.0 returned such a page as it came.

Remove checks for `undefined` and `null` after `get()`, and in tests give a faked response the keys the API sends (see [Tests](#tests)).

## Parameters

### `_order` names the keys a list sorts by

`_order` was a `string`. It now takes the keys the list sorts by, each optionally followed by `,0` (descending, the default) or `,1` (ascending), and in most lists up to three of them joined by `|`. Most lists answer 400 to any other key, so a key that no longer compiles did not work before. A variable needs the type of its list:

```ts before
// Before
const _order: string = 'name,1';
await client.publishing.campaigns.list({ _order });
```

```ts
import type { CampaignOrder } from 'oktopost';

const _order: CampaignOrder = 'name,1';
await client.publishing.campaigns.list({ _order });
```

The types are `UserOrder`, `CampaignOrder`, `MessageOrder`, `PostOrder`, `TagOrder`, `ClickOrder`, `ExportOrder`, `WebhookOrder` and `ConversationTagOrder`. `LinkListParams`, `AdvocateListParams`, `DashboardListParams`, `CannedResponseListParams` and `CustomCalendarEventListParams` sort by one key. Users and messages refuse `created,0`, and custom calendar events take the key without a direction. `MediaListParams` and `UploadListParams` have no `_order`: the API ignores it, and lists the last modified media and the newest uploads first. `FolderListParams.orderBy` is `'created' | 'name'`.

### Method by method

| Method                                                                              | What to change                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `advocacy.advocates.list()`                                                         | Add `boardId` when you pass `role`, `customFields`, `leaderboard`, `lastSeen`, `notSeen`, `neverSeen`, `sharesPeriod`, `shareAmountOperator` or `shareAmountValue`, and pass one of `lastSeen`, `notSeen` and `neverSeen`, not two. The API answers 400 otherwise. The params of `listAll()` are `AdvocateListAllParams`          |
| `approvals.workflowItems.list()`                                                    | `page` is `_page` and `count` is `_count`. The API never read the old names, so every call returned the first 20 items                                                                                                                                                                                                            |
| `events.webhooks.update()`                                                          | Remove `isHidden`: the API ignores it on an update                                                                                                                                                                                                                                                                                |
| `inbox.comments.list()`                                                             | Replace `postlogId` with `inbox.comments.listByPostlog(postlogId)`. The API ignored it and returned the comments of the whole account. For comments older than the 100 that a call returns, pass the new `beforeDate` and `beforeActivityId`                                                                                      |
| `inbox.conversationTags.list()`                                                     | `_count` is 1 to 20 instead of 25, 50 or 100, which the API refuses                                                                                                                                                                                                                                                               |
| `media.uploads.list()`, `listAll()`                                                 | Pass `source` as the upload was created with it, and remove an `encodeURIComponent()` around it. The API decodes the URL once more, as its docs say; the SDK encodes it for that now                                                                                                                                              |
| `advocacy.stories.create()`, `update()`, `publishing.messages.create()`, `update()` | The new `tags` takes tag names. `tags: []` means no tags: an update removes them, and a new message does not take its campaign's. With `tags: []` the API ignores `tagIds`. 2.0.0 had no `tags` in its types, but passed on a list that JavaScript code gave and sent nothing for an empty one: leave `tags` out to keep the tags |
| `publishing.calendar.customEvents.update()`                                         | Pass the id first, as in every other `update()`: `update({ id, title })` is `update(id, { title })`                                                                                                                                                                                                                               |
| `publishing.messages.list()`, `listAll()`                                           | Pass `campaignId`, `ids` or both: the API answers 400 without either. The params of `listAll()` are `MessageListAllParams`. Remove `network`, which the API never applied, and filter the result                                                                                                                                  |
| `publishing.posts.list()`, `listAll()`                                              | Remove `source: 'Embedded'` and `'Native'`, which the API refuses as a filter                                                                                                                                                                                                                                                     |
| `streams.streams.create()`                                                          | See below                                                                                                                                                                                                                                                                                                                         |
| `streams.streams.list()`                                                            | Replace `position`, which the API never read as a filter, with `_order: 'position,1'`                                                                                                                                                                                                                                             |

`streams.streams.create()` failed on every call. It takes the profile as `credential`, and the API takes the network from the profile. A `keyword` stream needs `keyword`, a `feed` stream needs `user`, an X handle:

```ts before
// Before
await client.streams.streams.create({
  streamTabId,
  credentialId,
  network: 'Twitter',
  type: 'keyword',
  keyword: 'b2b',
});
```

```ts
await client.streams.streams.create({
  streamTabId: '018000000000001',
  credential: '003000000000001',
  type: 'keyword',
  keyword: 'b2b',
});
```

`IntegrationType` has no `netresults` and `mautic` any more, and `hubspot`, `linkedinAds`, `salesforce`, `marketo` and `proofpoint` are new. The list filter and `IntegrationListItem.Type` also include `slack`. Pass `{ type: 'slack' }` to list Slack integrations. The unfiltered list leaves them out.

### Calls that had no effect

2.0.0 sent the parameters of these calls in the body of a PUT or DELETE, which the API does not read. They work now. Check that your code still wants what they do:

- `account.socialProfiles.update()` reported success and changed nothing.
- `account.teamEntities.remove()` and `advocacy.boardMessages.remove()`, now `delete()`, and `advocacy.advocates.delete()` failed with a 400 every time.

The update is a POST to `/credential/:id` with a form body now, and the deletes send their parameters on the query string.

Two calls that worked are sent another way, which matters only to a test that checks the request: `approvals.workflowItemNotes.create()` is a POST to `/workflow-item-note/:id` with the note in the body, instead of a PUT with both on the URL, and `publishing.calendar.customEvents.delete()` sends `id` on the query string instead of in the body.

### Lists that return other items

These calls compile as before. Remove code that made up for what 2.0.0 did, such as paging of your own.

- `media.folders.list()` with `orderDir: 'desc'` lists the newest folders first. With 2.0.0 the oldest came first.
- `leads.activities.listAll()` yields every activity. 2.0.0 stopped after the first 100. The requests carry the `Next` of the page before as `next`, and no `_page`.
- `account.teams.listAll()` yields each team once, from one request without `_page` and `_count`. On an account with more than 100 teams, 2.0.0 yielded every team more than once.

## Fields

The types follow what the API sends. A field that no longer compiles was `undefined` at runtime, or had another type than the one declared. The [changelog](../CHANGELOG.md#fixed-type-change) lists the fields that were added.

### Post profiles are a list

`Post.Credentials` is a `string[]`. The API joins the ids with `,` in a list and with `|` everywhere else; the SDK splits both. The compiler finds a `split()`, but not these, so look for them: `!post.Credentials`, which was true for a post without profiles and never is now (check `length === 0`); `length`, which counted characters and now counts ids; and a template string, which joins the ids with `,`.

```ts before
// Before
const profileIds = post.Credentials.split('|');
```

```ts
const post = await client.publishing.posts.get('004000000000001');
const profileIds = post.Credentials;
```

### Stories

A single story has `Messages`, `Media` and `Topics` as maps keyed by id, and `Tags` as a list of `{ Id, Tag }`. Only a list has them as lists, with the names of the topics and tags:

```ts before
// Before
const story = await client.advocacy.stories.get(storyId);
story.Messages.forEach((message) => console.log(message.Network));
const topics = story.Topics.map((topic) => topic);
```

```ts
const story = await client.advocacy.stories.get('0AS000000000001');
Object.values(story.Messages).forEach((message) => console.log(message.Network));
const topics = Object.values(story.Topics).map((topic) => topic.Name);
const tags = story.Tags.map((tag) => tag.Tag);
```

Code that takes stories from both `get()` and `list()` needs `Story | StoryListItem`, or the fields the two share.

### Workflow items and dashboard widgets

Each is a union: check which one you have before you read its fields.

```ts
const { Items } = await client.approvals.workflowItems.list();
for (const item of Items) {
  if (item.MessageId !== undefined) console.log('Message', item.MessageId);
  else if (item.PostId !== undefined) console.log('Post', item.PostId);
  else console.log('Story', item.StoryId);
}

const dashboard = await client.analytics.dashboards.get('dsh000000000001');
for (const widget of dashboard.Widgets) {
  if (widget.Type === 'report') console.log(widget.ChartType, widget.Source);
}
```

### Webhooks

`IsEnabled` is a `boolean` from `events.webhooks.get()`, `create()` and `update()`, and `0 | 1` from the list. Neither has `IsHidden`, and only the list has `LastExecutionDate`, which is `'-'` for a webhook that never sent anything. `WebhookLogEntry.Payload` is the JSON text that was sent:

```ts before
// Before
const webhook = await client.events.webhooks.get(webhookId);
const isOn = webhook.IsEnabled === 1;
const { Items } = await client.events.webhookLog.list(webhookId);
console.log(Items[0].Payload.event);
```

```ts
const webhook = await client.events.webhooks.get('0WA000000000001');
const isOn = webhook.IsEnabled;
const { Items } = await client.events.webhookLog.list('0WA000000000001');
for (const entry of Items) {
  const payload: unknown = JSON.parse(entry.Payload);
  console.log(entry.ResponseCode, typeof payload);
}
```

### Removed or renamed fields

| Field in 2.0.0                                                            | 3.0.0                                                          |
| ------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `AdvocateShare.Picture`                                                   | removed                                                        |
| `Advocate.BoardIds`                                                       | `Boards`, a list of `{ Id, Name }`                             |
| `Conversation.ProfileName`                                                | removed                                                        |
| `ConversationAssignment.ItemId`                                           | `Ids`, a `string[]`                                            |
| `ConversationTagRef.Name`                                                 | `Value`                                                        |
| `CustomCalendarEvent.Created`, `Modified`, `AccountID`                    | removed                                                        |
| `Dashboard.Type`, `Teams`                                                 | removed                                                        |
| `DashboardWidget.X`, `Y`, `Width`, `Height`                               | removed                                                        |
| `LeadActivity.LeadId`                                                     | `ContactId`                                                    |
| `Postlog.Status === 'failed'`                                             | `'error'`                                                      |
| `PostlogStats.Likes`, `Shares`, `Comments`                                | `EngagementsCommon.LikesAdded`, `SharesAdded`, `CommentsAdded` |
| `PostlogStats.MediaClicksAdded`, `DetailExpandsAdded`, `UserFollowsAdded` | removed                                                        |
| `WebhookConfig.IsHidden`, `LastExecutionDate`                             | removed; the list's items keep `LastExecutionDate`             |
| `WorkflowItemAuthor.Created`                                              | removed                                                        |

### Fields with another type

| Field                                        | 2.0.0                     | 3.0.0                                                                                               |
| -------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------- |
| `Advocate.Topics`                            | topic ids                 | a list of `{ Id, Name }`                                                                            |
| `AdvocateShare.Media`                        | `unknown`                 | `string`, only when the share has media                                                             |
| `AdvocateCustomField.Option`                 | `Record<string, unknown>` | `{ ID, Value }`, or `{}` when the advocate left the field blank: check `Option.Value !== undefined` |
| `BoardConfig.NotificationsTimeUTC`           | `string`                  | `number`                                                                                            |
| `BoardConfig.Roles[].Matrix`                 | absent                    | A permission can be `null`. Check for `true` to test whether it is granted.                         |
| `BoardConfig.SignUpDomains`                  | `boolean`                 | `string`, the domains separated by commas                                                           |
| `CalendarResponse.Media`                     | `unknown[]`               | a map of `CalendarMedia` keyed by id                                                                |
| `DashboardListItem.LinkSharingVisibility`    | `string`                  | `'none' \| 'anyone' \| 'anyone_with_password'`                                                      |
| `DashboardReportData.Data`                   | a list of rows            | the rows, or one object for a KPI widget                                                            |
| `ExportDestination.Email`                    | `string`                  | `string \| string[]`                                                                                |
| `FirstComment.ScheduledAt`                   | `number`                  | a date string                                                                                       |
| `MediaListItem.VideoId`                      | `string \| null`          | `number \| null`                                                                                    |
| `MessageListItem.Network`, `Message.Network` | `Network`                 | `SocialNetwork`, which has no `YouTube`: compare with `'Youtube'`, as the API writes it             |
| `Post.UpdateStatus`                          | `number`                  | `number`, or `'1'` on a post just created                                                           |
| `SocialProfile.Network`                      | `string`                  | `SocialNetwork`                                                                                     |
| `Story.PreviewFrame`                         | `string \| null`          | `number \| null`                                                                                    |
| `Topic.Used`, `Subscribers`                  | `string`                  | `number`                                                                                            |
| `TargetingPreset.Geography`                  | `string[]`                | a list of `{ value, name }`                                                                         |
| `User.HasBrowserExtension`                   | `number`                  | `number`, or `''` on a user just created                                                            |
| `UserListItem.Role`                          | `UserRole`                | `string`, since an account may have custom roles                                                    |
| `VideoValidation.errors`                     | `string[]`                | an object keyed by the rule the video breaks, `{}` when it is valid                                 |

`publishing.calendar.get()` drops `Result`. Its maps (`Campaigns`, `Credentials`, `Media`, `Messages`, `Posts` and `FirstComments`) now return `{}` when empty. Use `Object.keys(calendar.Posts).length` to count posts. `Postlogs`, `CommentLogs` and `CustomEvents` stay arrays.

The calendar has another time zone than the other results: `CalendarPost.StartDateTime` is in the time zone of the API user, and the new `CalendarPost.StartDateTimeUTC` is the same moment in UTC.

These types have new members, so an exhaustive `switch` over one of them needs the new cases:

| Type                       | New members                                 |
| -------------------------- | ------------------------------------------- |
| `Network`, `SocialNetwork` | `TikTok`, `Threads`, `Bluesky`, `WhatsApp`  |
| `PostStatus`               | `running`, `deleted`                        |
| `PostSource`               | `Native`                                    |
| `MediaType`                | `Audio`                                     |
| `Campaign.Status`          | `deleted`                                   |
| `SocialProfile.Status`     | `deleted`                                   |
| `Conversation.Status`      | `deleted`, `placeholder`                    |
| `Postlog.Status`           | `deleted`, and `error` in place of `failed` |
| `ExportDetail.Status`      | `hidden`                                    |
| `WebhookEventType`         | `nativePostAdded`, `newClick`               |

### Fields that may be missing or `null`

The types of these fields now allow a missing value. Handle it where the compiler points.

- **May be `null`**: `Campaign.LastCommentFound`; `Conversation.AssigneeId`; `DashboardListItem.Name`, `Description`, `CreatedBy` and `CreatorName`; `FirstComment.Text` and `CampaignId`; `Lead.Name`, `FirstName` and `LastName`; `LeadActivity.ProfileId`; `LeadProfile.Url`; `LeadRemoteLink.RemoteIdentifier`; `LinkListItem.MessageId`, `PostlogId` and `CredentialId`; `Story.Description`, `ModifiedBy` and `PostlogId` (`null` rather than missing on a story that is not a repost); `StoryMessage.VideoPreview`, `VideoTitle` and `VideoSubtitle`; `Stream.StreamTabId`, when its tab was deleted, and `CredentialId`, when `updatePosition()` moves a stream whose profile the API user may no longer use; each list of `TargetingPreset`; `WorkflowItem.Status`, on an account without workflows.
- **May be missing**: `AdvocateShare.Media` and `EndDateTime`; `DashboardListItem.LinkSharingVisibility`; `DashboardReportData.Entities`; `ExportDetail.LastRunDate` and `LastRunFile`; `Lead.RemoteLeads`; `NotificationSettings.EmailOnNewAssignment`, `EmailOnNoteAdded`, `EmailOnNoteMention`, `EmailOnStatusChange` and `SendDailyEmailReport`; `PostlogStats.LinkClicks`.

## Errors

### Connection failures

Look for `TypeError`, `'fetch failed'`, `cause.code`, and places that show or log `err.message`.

A request that gets no response throws an `OktopostConnectionError`, whose `cause` is what `fetch` threw and whose `code` is the system error code. 2.0.0 passed on what `fetch` threw, a `TypeError` with Node's own.

Its text is another one too: `fetch failed` is now `Request to POST /integration-action got no response: fetch failed (ECONNREFUSED)`. It is written for a log. Where people read `err.message`, show them a text of your own.

```ts before
// Before
function isConnectionFailure(err: unknown): boolean {
  return err instanceof TypeError && err.message === 'fetch failed';
}
```

```ts
import { OktopostConnectionError } from 'oktopost';

function isConnectionFailure(err: unknown): boolean {
  return err instanceof OktopostConnectionError;
}

function isHostUnknown(err: unknown): boolean {
  return err instanceof OktopostConnectionError && err.code === 'ENOTFOUND';
}

function cannotHaveRun(err: unknown): boolean {
  return err instanceof OktopostConnectionError && err.requestNotSent;
}
```

`requestNotSent` is `true` when the connection was never opened, so a write did not go out. When it is `false`, a POST, PUT or DELETE may have saved its write although no answer arrived. It replaces a list of system codes of your own. With `retryWritesOnServerError` it speaks of the last attempt only: an earlier one may have saved the write.

`OktopostConnectionError` extends `OktopostError`, so a branch on `instanceof OktopostError` that meant "the API answered" now takes connection failures too. Its `statusCode` is `undefined` for them.

### The order of `instanceof` checks

`OktopostAuthError` extends `OktopostApiError` now, as `OktopostPermissionError`, `OktopostNotFoundError` and `OktopostRateLimitError` do. Check the four before `OktopostApiError`:

```ts
import { OktopostApiError, OktopostAuthError, OktopostRateLimitError } from 'oktopost';

function describe(err: unknown): string {
  if (err instanceof OktopostAuthError) return 'Check the API key and what its user may access';
  if (err instanceof OktopostRateLimitError) return `Over the ${err.limit} limit`;
  if (err instanceof OktopostApiError) return err.messages[0] ?? `Status ${err.statusCode}`;
  return 'No answer from Oktopost';
}
```

### Rate limits

Look for `Errors.API.RateLimit`, `retryAfter`, and code that treats every `OktopostRateLimitError` as a short one.

The API has two kinds of limits, and sends no `Retry-After` with either, so `retryAfter` is `undefined`:

- **`limit: 'plan'`**, the API user's calls per second or quota for the period. The API answers 400 with `Errors.API.RateLimit`, which 2.0.0 threw as a plain `OktopostApiError`. A call over the rate works again a second later; a used-up quota does not until the period ends.
- **`limit: 'burst'`**, a 429 for too many calls in 5 seconds. More than 120 from one API user or one IP address block that user or address for 15 minutes; more than 240 from all the users of an account are refused only until the account's calls of the last 5 seconds are fewer. The API answers the same for both; a wait of 15 minutes outlasts the block.

```ts before
// Before
function isPlanLimit(err: unknown): boolean {
  return err instanceof OktopostApiError && err.errors?.API?.RateLimit !== undefined;
}
function retryInSeconds(err: OktopostRateLimitError): number {
  return err.retryAfter ?? 1;
}
```

```ts
import { OktopostRateLimitError } from 'oktopost';

function isPlanLimit(err: unknown): boolean {
  return err instanceof OktopostRateLimitError && err.limit === 'plan';
}
function retryInSeconds(err: OktopostRateLimitError): number {
  return err.retryAfter ?? (err.limit === 'burst' ? 15 * 60 : 60);
}
```

Do not read a rate limit from `statusCode`: it is the status the API answered with, 400 for the plan limit. A 5xx is never a rate limit.

### Messages, `errors` and `codes`

Look for comparisons with `err.message`, and for `err.errors?.`.

- `message` is the first message the API sent, for a 401, 403 and 404 too. The fixed texts of 2.0.0, such as "Authentication failed: invalid Account ID or API Key", are defaults for an answer without a message, and the 401's is "Unauthorized: the API refused the credentials or access to this resource". 2.0.0 took the generic text of `Errors.API.Error` first where the API sent a specific one as well. A 429 without a message says "Too Many Requests". Check the class of the error and `codes` rather than its text.
- The API's own text can be a general one. A 404 often says "The page you are looking for was not found", whatever you asked for. Code that shows `err.message` to people needs its own text for an `OktopostNotFoundError`. An id the API does not know is a 400 from most methods ("Object not found."), an `OktopostApiError` and not an `OktopostNotFoundError`.
- `errors` is typed as the API sends it: a group may hold a string or a list instead of an object, and the whole may be a list. `err.errors?.API` does not compile. `codes` is always keyed by group and type, and `messages` is the flat list.
- `errors` and `codes` are `undefined`, instead of `[]`, when the API sent them empty.

```ts before
// Before
if (err instanceof OktopostApiError && err.errors?.Webhook?.Exists) {
  console.log('This URL already has a webhook for the event');
}
```

```ts
import { OktopostApiError } from 'oktopost';

try {
  await client.events.webhooks.create({
    name: 'Posts',
    event: 'postSent',
    url: 'https://example.com/oktopost',
  });
} catch (err) {
  if (err instanceof OktopostApiError && err.codes?.Webhook?.Exists !== undefined) {
    console.log('This URL already has a webhook for the event');
  } else {
    throw err;
  }
}
```

To read `errors` itself, rule out the list and check that the group is an object: `!Array.isArray(err.errors) && typeof err.errors?.Post === 'object'`.

### Error pages and redirects

Look for branches on `OktopostApiError` that take it as a refusal by the API, and for checks of the plain `OktopostError` and its `statusCode`.

- Every answer with a status outside 2xx is an `OktopostApiError`, or the subclass of its status, also when its body is not JSON. 2.0.0 threw a plain `OktopostError` for the HTML page that a proxy or load balancer sends with a 502 or 504. `err.message` is the same text as before. A 2xx whose body is not JSON is still a plain `OktopostError`.
- A 4xx or 5xx whose body cannot be read, because the connection breaks or the body stalls, is still an `OktopostResponseBodyError` or an `OktopostTimeoutError` with that `statusCode`, and not an `OktopostApiError`. A 401, 403, 404 or 429 keeps its own class.
- `messages` is empty when the answer carried no message from the API. That is always so for such a page, and can be so for an answer of the API itself. After a POST, PUT or DELETE, a 5xx does not say whether the write was saved, whoever sent it.
- The client follows no redirect. 2.0.0 did, as `fetch` does by default: a POST answered with a 301, 302 or 303 went on as a GET without its parameters, so an update could resolve although nothing was updated. Now a 3xx throws, "POST /campaign/… was answered with a redirect (status 301), which the client does not follow: check baseUrl". If your `baseUrl` is an address that redirects, set it to the one it leads to.
- A custom `fetch` must pass `redirect: 'manual'` on. When its response says that it followed a redirect (`redirected` is `true`), the call throws `OktopostConfigError`, whatever the status. A wrapper that picks the options it forwards needs `redirect` among them.

```ts before
// Before
function hasNoApiMessage(err: unknown): boolean {
  return err instanceof OktopostError && !(err instanceof OktopostApiError);
}
```

```ts
import { OktopostApiError, OktopostError } from 'oktopost';

function hasNoApiMessage(err: unknown): boolean {
  return (
    err instanceof OktopostError &&
    (err.statusCode ?? 0) >= 500 &&
    !(err instanceof OktopostApiError && err.messages.length > 0)
  );
}
```

## Client options

The constructor checks every option and throws `OktopostConfigError`, also for a missing `accountId` or `apiKey` (an `Error` in 2.0.0) and a missing config (a `TypeError`). `undefined` and `null` count as not set, so an optional setting can be passed on as it is, with TypeScript's `exactOptionalPropertyTypes` too:

```ts
const client = new Oktopost({
  accountId: process.env.OKTOPOST_ACCOUNT_ID ?? '',
  apiKey: process.env.OKTOPOST_API_KEY ?? '',
  baseUrl: process.env.OKTOPOST_BASE_URL,
});
```

These values, which 2.0.0 accepted, throw:

| Option                                      | Refused                                                                                      | Write                                                                        |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `timeout`                                   | `0`, negative numbers, `NaN`, `Infinity`, numbers above 2147483647, and strings              | Milliseconds from 1 to 2147483647. Nothing turns the timeout off             |
| `maxRetries`                                | negative numbers, fractions, `NaN`, `Infinity`, and strings                                  | A whole number, `0` for none                                                 |
| `maxRateLimitWaitMs`                        | negative numbers, `NaN`, and strings                                                         | `0` for "never wait"                                                         |
| `region`                                    | anything but `'us'` and `'eu'`, such as `'EU'` or `''`. With `baseUrl` set it is not checked | `'us'` or `'eu'`                                                             |
| `baseUrl`                                   | `''`, a relative address, and one with credentials, a query, a fragment or white space       | An absolute URL that ends with `/v2`, such as `https://proxy.example.com/v2` |
| `baseUrl` with `http://`                    | any host but `localhost`, `127.0.0.1` and `[::1]`, since every request carries the API key   | `https://`                                                                   |
| `accountId`, `apiKey`                       | white space at the start or the end, such as the line break of a file the key is read from   | `key.trim()`                                                                 |
| `fetch`, `onRequest`, `onResponse`          | anything but a function                                                                      |                                                                              |
| `retryWritesOnServerError`, `shareThrottle` | anything but a boolean (both are new)                                                        |                                                                              |

`baseUrl` includes the API's version: the SDK appends paths such as `/me` to it and adds no `/v2` of its own. A trailing slash is removed.

## Requests

### The shared throttle

The clients of one account and `baseUrl` in a process share one throttle: one call every 20 ms and at most 102 in 6 seconds between them. The API blocks an API user, and an IP address, for 15 minutes after 120 calls in 5 seconds, so a process that built a client per request or per job could reach the block although each client kept to the limit.

Calls of such clients now wait for each other, and jobs that ran in parallel for one account take longer. Where something else already limits the calls, `shareThrottle: false` gives a client its own throttle, as in 2.0.0. Tests are affected too: see [Tests](#tests).

`timeout` does not count the wait for the throttle: it starts when the request is sent. A job with a deadline should pass a signal, which covers the wait as well; the call then throws an `OktopostAbortError`:

```ts
await client.publishing.campaigns.delete('002000000000001', {
  signal: AbortSignal.timeout(10_000),
});
```

### Writes after a 5xx

A POST, PUT or DELETE that the API answers with a 5xx is thrown, not sent again: the API may have saved it before it failed, so a second send can create a second post. A GET is retried as before. To get the 2.0.0 behaviour, when every write your client sends is safe to repeat:

```ts
const client = new Oktopost({
  accountId: 'your-account-id',
  apiKey: 'your-api-key',
  retryWritesOnServerError: true,
});
```

### Values the SDK refuses to send

Each of these throws an `OktopostArgumentError` before anything is sent, with a message that names the parameter or the path. 2.0.0 sent something else than you passed, or nothing:

- **An id that is empty, `undefined`, `null`, `'.'`, `'..'`, or not a string or a number.** `publishing.campaigns.delete('')` sent `DELETE /v2/campaign/`, and `get(undefined)` asked for a campaign called "undefined". Check the id before the call. An id is also encoded as one path segment now, so one that holds `/` or `?` no longer reaches another endpoint: remove your own `encodeURIComponent()` around an id you pass to a method, which would encode it twice.
- **A `Date`, `Map`, `Set`, `URL`, Promise, class instance, function, symbol, `NaN` or `Infinity` as a parameter**, at any depth, or in place of the parameters object. 2.0.0 left a `Date` out without a word, and took a Promise, as a forgotten `await` gives, for no parameters. Pass the string or Unix time that the parameter's type names, and spread a class instance into a plain object (`{ ...params }`). In the `filters` of `publishing.calendar.get()`, which go out as JSON, a `Date` is still sent as its ISO text.
- **An array in place of the parameters object**, which 2.0.0 sent under its indexes (`0=a`), **`false`, `0` or `''` there**, which it took for no parameters (write `undefined`, as in `condition ? { ... } : undefined`), **and an object or array that contains itself**, which ended in a `RangeError`.
- **A string with half of a surrogate pair**, as left by cutting an emoji in two. Cut text by code points, or call `toWellFormed()` on it.

Such a call did not run, so nothing has to be undone: correct the value and call again. Code that reports a failed write as "may have gone through" should not say so here. Check for it with `instanceof OktopostArgumentError`.

```ts before
// Before
await client.publishing.posts.create({ ...post, startDateTime: new Date('2026-07-01T09:00:00Z') });
```

```ts
const startDateTime = Math.floor(Date.parse('2026-07-01T09:00:00Z') / 1000); // Unix seconds
await client.publishing.posts.create({
  messageId: '005000000000001',
  credentialIds: '003000000000001',
  startDateTime,
});
```

### Booleans in a request

`true` is sent as `1` and `false` as `0`, on the query string and in the body, in calls through `getHttpClient()` too. 2.0.0 sent the words. Every endpoint reads the digits, so your calls need no change; a test that checks the URL or the body does. Every yes/no parameter now takes a boolean, `0` or `1`, whichever of them it took before: its type is `Flag`.

### Calls through `getHttpClient()`

- `put(path, params)` and `delete(path, params)` send `params` on the query string. The API reads no body on these methods, except on `/calendar/custom-events`, so parameters that had no effect now take effect. To send a body there, use `request('PUT', path, { body })`.
- A path starts with `/`. `get('me')` requested `/v2me`.

```ts before
// Before
await client.getHttpClient().get('me');
```

```ts
await client.getHttpClient().get('/me');
```

3.0.0 has methods for some calls that had to be made this way: `account.integrations` with `executeAction()`, `events.webhookEvents`, and `url` in `events.webhooks.list()`.

```ts before
// Before
await client.getHttpClient().post('/integration-action', {
  id: integrationId,
  actionName: 'lead.create',
  payload: JSON.stringify(lead),
});
const { Sample } = await client
  .getHttpClient()
  .get<{ Sample: unknown }>('/webhook/events/postSent');
```

```ts
const result = await client.account.integrations.executeAction('014000000000001', 'lead.create', {
  email: 'jane@example.com',
});
const sample = await client.events.webhookEvents.get('postSent');
const { Items } = await client.events.webhooks.list({ url: 'https://example.com/oktopost' });
```

## Hooks

- `onRequest` gets every header but `Authorization`, which carries the API key. A hook that told clients apart by it can close over its own label.
- `onResponse` is called for every response whose body was read. 2.0.0 skipped a 401, 403, 404 and 429, and a body that is not JSON, so counts and logs grow. `body` is the text when it is not JSON.
- The parameters of a PUT or DELETE are in the `url` that `onRequest` gets, not in `body`.
- `onResponse` gets its own copy of the body. A hook that changed the result, or turned a success into an error by setting `Result`, has no effect: change the result after the call.
- An error that `onResponse` throws for one of these answers fails the call with `OktopostHookError`, in place of the error of the status.
- `OktopostRequestInfo` and `OktopostResponseInfo` have a required `attempt`. Add it where a test builds one.

```ts before
// Before
function instrument(config: OktopostConfig): Oktopost {
  return new Oktopost({
    ...config,
    onRequest: ({ headers, url }) => console.log(headers.Authorization, url),
  });
}
```

```ts
import type { OktopostConfig } from 'oktopost';

function instrument(label: string, config: OktopostConfig) {
  return new Oktopost({
    ...config,
    onRequest: ({ url, attempt }) => console.log(label, url, attempt),
  });
}
```

## Webhook deliveries

Look for `constructEvent`, `WebhookEvent`, and fields named `event`, `timestamp`, `webhookId` or `data` on a delivery.

Oktopost sends a JSON array of payloads. The `{ event, timestamp, webhookId, data }` object that `constructEvent()` promised never existed, so a handler built on it never saw its event. `constructEvents()` returns the array. A payload does not name its event: give each webhook its own URL, or tell them apart by the `X-Oktopost-Webhook` header.

```ts before
// Before
import { constructEvent } from 'oktopost/webhooks';

const event = constructEvent(rawBody, signature, secret);
if (event.event === 'postSent') {
  handlePost(event.data);
}
```

```ts
import { constructEvents, OktopostWebhookSignatureError } from 'oktopost/webhooks';

try {
  const payloads = constructEvents(rawBody, signature, secret);
  console.log('Verified webhook delivery', payloads.length);
} catch (err) {
  if (err instanceof OktopostWebhookSignatureError) {
    console.log('Not from Oktopost: answer 401');
  } else {
    throw err;
  }
}
```

- A delivery that does not verify throws `OktopostWebhookSignatureError` instead of `Error('Invalid webhook signature')`.
- `verifyWebhookSignature()` returns `false` where it threw a `TypeError` or a `RangeError`: for a missing header, a header given as an array, and a body that is `null`, `undefined` or a number. You can pass `req.headers['x-oktopost-secret']` as it is.
- It returns `false` for a signature in uppercase, which Oktopost never sends. A test that signs its own bodies must use lowercase hex.
- Both throw `OktopostConfigError` for an empty secret. 2.0.0 accepted it, so a receiver with no secret configured took deliveries from anyone who signed with the empty key. Check that the setting reaches your handler.
- The signature is in `X-Oktopost-Secret`. If you copied the webhook example of 2.0.0, it read `X-Oktopost-Signature`, which Oktopost does not send.

## Tests

**Errors are built with their constructors.** `OktopostApiError.fromResponse()` and `OktopostRateLimitError.fromResponse()` are gone, and the third parameter of `OktopostApiError` is an options object. `OktopostAuthError`, `OktopostPermissionError` and `OktopostNotFoundError` take `(message?, options?)`.

```ts before
// Before
new OktopostApiError('Webhook does not exist', 500, { Webhook: { NotExists: '…' } });
OktopostApiError.fromResponse(400, { Errors: { API: { RateLimit: 'Rate limit exceeded' } } });
OktopostRateLimitError.fromResponse(429, undefined, '840', 'Too Many Requests');
```

```ts
import { OktopostApiError, OktopostRateLimitError } from 'oktopost';

new OktopostApiError('Webhook does not exist', 500, { errors: { Webhook: { NotExists: '…' } } });
new OktopostRateLimitError('Rate limit exceeded', {
  statusCode: 400,
  limit: 'plan',
  errors: { API: { RateLimit: 'Rate limit exceeded' } },
});
new OktopostRateLimitError('Too Many Requests', { limit: 'burst' });
```

In JavaScript, an old call with `errors` as the third argument runs and leaves `err.errors` undefined.

**Faked answers need the keys the API sends.** A `list()` throws without an `Items` list and a `Total`. A method that resolves to one thing throws without its key: `get()`, `create()` and `update()`, and `account.integrations.executeAction()`, whose key is `IntegrationAction`. `me()` needs `User` and `Account`. `{ Result: true }` is enough for a method that resolves to `void`.

**A faked `fetch` must resolve to a response.** An answer without a numeric `status`, or without a `text()` that resolves to a string, such as the `undefined` of a mock that was given no answer, throws an `OktopostConfigError` at once. 2.0.0 accepted a stub without `text()` for a 401, 403, 404 and 429. Return a real `Response`.

**A connection failure is an `OktopostConnectionError`.** A test that rejects its `fetch` with an `Error` gets that error as the `cause`.

**The throttle is shared between the tests of a file**, when they use the same account and `baseUrl`:

- With real timers, a call can start up to 20 ms after it is made. Wait for your fake `fetch` to be called on real time, such as with `vi.waitFor()`, not for a number of ticks.
- With fake timers, the second call on an account waits for 20 ms of fake time, also when another client makes it. Advance the clock between calls, with `advanceTimersByTimeAsync(20)`, or the test never ends.
- Await every call: one that a test leaves behind can go out during the next test, through that test's `fetch`.

`shareThrottle: false` on the clients of the tests removes the waits between clients; the calls of one client are spaced as in 2.0.0.

**A global `fetch` replaced after the client was built is used.** The client calls `globalThis.fetch` as it is at each request, so `vi.stubGlobal('fetch', …)` and MSW work for clients built earlier.
