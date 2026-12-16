# Changelog

Versions follow semantic versioning, with one exception for types that were wrong about the API: see [Versioning](https://github.com/Oktopost/oktopost-typescript-sdk/blob/main/docs/versioning.md).

## 3.0.0

The SDK was checked, method by method, against what the Oktopost API reads and sends, and this release is the result. Calls that 2.0.0 sent in a form the API could not read work, types say what the API sends, results come without the API's envelope, and errors say what went wrong. Credentials stay out of logs, and the clients of one account no longer add up to the API's block.

**Upgrading:** the [migration guide](https://github.com/Oktopost/oktopost-typescript-sdk/blob/main/docs/migrating-to-3.md) goes through the breaking changes with code for before and after, from 2.0.0 and from 1.x. The [table of results](#results-and-names-method-by-method) below lists every method whose result has another type.

The release covers the Oktopost REST API as documented up to version 2.23.1, with the CRM integrations and webhooks APIs. The README's API Coverage section lists what is not covered. The parity with API v2.18.0 that 1.0.8 claimed, and the full coverage of 1.0.0, did not hold: the entries below list the endpoints and parameters that were missing and the calls the API could not read.

### Breaking

#### Names and exports

- The package root exports these values only: `Oktopost`, the error classes and `SDK_VERSION`. `BaseHttpClient`, the namespace classes (`AccountNamespace`, `PublishingNamespace`, …) and the resource classes (`CampaignsResource`, `MediaResource`, …) are type exports: name them in your own signatures and reach them through a client, `client.getHttpClient()` and `client.publishing.campaigns`. `new BaseHttpClient(config)`, `new CampaignsResource(http)`, `instanceof` against them and `extends` no longer compile, and they are not on the module at runtime. `BaseResource` and `HttpClientConfig` are no longer exported. To call an endpoint the SDK does not cover, or one a subclass used to add, use `client.getHttpClient()` (README, Endpoints the SDK Does Not Cover), whose requests use the client's credentials, throttle, retries, timeout and hooks.
- `client.publishing.media` and `client.publishing.uploads`, deprecated aliases since 1.0.8, are removed, with the second parameter of the `PublishingNamespace` constructor that let them share instances with `client.media`: use `client.media.media` and `client.media.uploads`.
- `account.teamEntities.add()` and `remove()` are renamed `create()` and `delete()`, and so are `advocacy.boardMessages.add()` and `remove()`, as on the other resources. They take the same arguments, and `create()` sends what `add()` sent; `remove()` failed on every call, and `delete()` works (see Fixed). Their parameter types follow: `AddTeamEntitiesParams` is `CreateTeamEntitiesParams`, `RemoveTeamEntitiesParams` is `DeleteTeamEntitiesParams`, `AddBoardMessageParams` is `CreateBoardMessageParams` and `RemoveBoardMessageParams` is `DeleteBoardMessageParams`.
- `collectAll()` is removed: collect a `listAll()` with `await Array.fromAsync(client.publishing.campaigns.listAll())` (Node.js 22 and later). TypeScript declares `Array.fromAsync` in the `esnext.array` lib: add it to `lib` in `tsconfig.json` if yours does not include it.
- `BaseApiResponse`, `SingleApiResponse`, `PaginatedApiResponse`, `ConversationListResponse` and `ConversationTimelineEntry` are no longer exported (see Results).
- `AdvocateListParams`, `CommentListParams`, `CreateStreamParams`, `DashboardWidget`, `MessageListParams` and `WorkflowItem` are type aliases, so they can no longer be extended with `interface … extends`.

#### Results

- `publishing.calendar.get()` returns `{}` for an empty map of campaigns, credentials, media, messages, posts or first comments. In 2.0.0 an empty map was `[]`. Lists of sends, comment logs and custom events stay arrays.
- No method resolves to the API's envelope: a failure throws, so `Result` was `true` wherever a result carried it. A method now resolves to what the call is about. The table at the end of this section lists each method that changes:
  - A list resolves to `Page<T>`, `{ Items, Total }`, with the fields a list adds, such as `TotalUnfiltered` on `analytics.dashboards.list()`: replace `PaginatedApiResponse<T>` with `Page<T>`. `analytics.exports.list()` resolves to `Page<ExportItem>`, with the exports the API sends as `Exports` in `Items`. `leads.activities.list()` resolves to `LeadActivityListResponse` (`Items` and `Next`): that list pages by `Next`, and the API never sent a `Total`. A list the API sends without a total, such as `approvals.workflows.list()`, still resolves to an array.
  - A delete or action whose answer carries nothing but `Result` resolves to `void` instead of `BaseApiResponse`: every `delete()` but `account.socialProfiles.delete()`, and `inbox.conversations.reply()`, `updateStatus()` and `createSalesforceCase()`, `inbox.conversationTags.update()`, `leads.links.replace()`, `account.teamEntities.create()` and `advocacy.boardMessages.create()`. Code that reads `.Result` from them no longer compiles: `await` the call, which throws when it fails. `approvals.workflowItemNotes.create()` resolves to the `WorkflowItemNote` created.
  - `account.socialProfiles.delete()` resolves to the `SocialProfile` the API answers with: `Status` is `deleted`, unless the API kept the profile, hidden, for the ad accounts or advocates connected to it.
  - `advocacy.advocates.invite()` resolves to `{ Users }`, and `bulkInvite()` to `{ Users, Errors }`, where `Errors` is `[]` when the API refused no entry; 2.0.0 left it out then.
  - `me()`, `publishing.calendar.get()`, `approvals.workflowItemNotes.list()`, `approvals.workflowItems.list()`, `approvals.workflows.get()`, `approvals.workflowSteps.get()` and `analytics.dashboards.getReportData()` resolve without `Result`; `MeResponse`, `CalendarResponse`, `InviteAdvocatesResponse`, `BulkInviteAdvocatesResponse` and `WorkflowItemNoteListResponse` no longer have it.
  - `client.getHttpClient()` still resolves to the body as the API sent it, `Result` included.
- When a successful response lacks the key a method reads, or has `null` under it, the method throws an `OktopostError` that names the request and the key, instead of resolving `undefined` or `null`. The same applies to `publishing.postLog.listByPost()` and `uploads.validateVideo()`, which used to resolve `[]` and `{}`, and to every `listAll()`, which ended the list or skipped the page when a page had no `Items` or `Items` that is not a list. A `list()` that resolves to a `Page` throws the same way for a page without an `Items` list or a `Total`, which 2.0.0 returned as it came. `me()` throws the same way for an answer without `User` or `Account`. `advocacy.boards.get()` throws an `OktopostError` for an inactive board, where 2.0.0 could resolve to `null`. `advocacy.topics.create()` passes on the `null` the API sends (see below).
- `streams.streams.list()` resolves to `Page<Stream>` (`Items` and `Total`) instead of `Stream[]`: read `Items`, or use the new `listAll()`.
- `inbox.conversations.getTimeline()` resolves to `ConversationTimeline` (`{ Content, AuditTrail }`), the object the API always sent, and `addNote()` to `ConversationNote`. `ConversationTimelineEntry`, which both named, is removed: the API never sent that shape.
- `publishing.calendar.customEvents.list()` returns `Items` as an array, in the API's order. At runtime it used to be an object keyed by event ID, despite the array type.
- `advocacy.topics.create()` resolves to `BoardTopic | null` instead of `Topic`. It used to resolve `undefined` on every call. It resolves `null` when the API user's role may not create topics; if the board already has a topic with that name, you get the existing one.
- `advocacy.topics.update()` resolves to `BoardTopic` instead of `Topic`. It used to resolve `undefined`. `Name` is the new name; `Modified` still shows the previous change, because the API answers with the topic as it was before the rename.
- `publishing.links.update()` resolves to `LinkRecord` instead of `LinkListItem`. It used to throw `Error: Link update for '…' returned no items` on every call.
- `publishing.messages.list()` and `listAll()` return `MessageListItem`, which has no `Media`: the list never sent it. `get()`, `create()` and `update()` return `Message`, which has `Media`.
- `publishing.posts` methods return `Post.Credentials` as a `string[]` of profile ids instead of the string the API sends. The API joins the ids with `,` in `list()` and `listAll()` and with `|` in `get()`, `create()`, `update()` and `changeCampaign()`, so code that split on one of them got a single id from the others; the SDK splits on both. Replace `post.Credentials.split('|')` with `post.Credentials`.
- `advocacy.stories.get()`, `create()` and `update()` return `Story` as the API sends a single story: `Messages`, `Media` and `Topics` are objects keyed by id instead of lists, with each topic as `{ Id, Name }`, and `Tags` is a list of `{ Id, Tag }` instead of names. Read a map with `Object.values(story.Messages)`. `list()` and `listAll()` return `StoryListItem`, where `Messages` and `Media` are lists and `Topics` and `Tags` lists of names, as `Story` had them.
- `approvals.workflows.get()` resolves to `WorkflowDetail` instead of `Workflow`: its `Status` may also be `deleted`, since the API returns a deleted workflow by its id. `list()` leaves those out.
- `approvals.workflowItems.approve()` and `reject()` resolve to `WorkflowItem | undefined`. The API sends no item for a post that no longer waits for the API user's approval, although the approval or the rejection went through: that is so after the last step, and also when the post now waits for other people. A message or a story always comes back.
- `media.uploads.validateVideo()` resolves to `null` while the video is still being processed, instead of throwing `OktopostApiError` (status 400, "Please try again later"); other errors still throw. In each network's result, `errors` is an object keyed by the rule the video breaks, such as `{ duration: '…' }`, and `{}` when the video is valid, instead of `string[]`.
- `publishing.campaigns.create()` resolves to `CreatedCampaign` instead of `Campaign`: the API answers with the values it set before saving, so the counters are `''`, `StartDate` is the time of the call in unix seconds and `IsAutoGenerated` is `false`. `get()` returns the stored campaign.

#### Parameters

- `streams.streams.create()` sends the profile as `credential`; `credentialId` and `network` are removed (the API takes the network from the profile). `type` is a `StreamType`, `keyword` is required for `keyword` streams, and `user` (an X handle) is required for `feed` streams and not accepted for other types. The old parameters failed on every call with "Missing value for parameter credential".
- `StreamListParams` has no `position`, which the API never read as a filter; to sort by position pass `_order: 'position,1'`.
- `publishing.messages.list()` and `listAll()` require their params, with `campaignId`, `ids` or both: the API answers 400 without either. `network` is removed: the API never applied it and returned the messages of every network. `listAll()` takes `MessageListAllParams`.
- `PostListParams.source` does not take `Embedded` or `Native`: the API refuses them as a filter.
- `AdvocateListParams` needs `boardId` with `role`, `customFields`, `leaderboard`, `lastSeen`, `notSeen`, `neverSeen`, `sharesPeriod`, `shareAmountOperator` or `shareAmountValue`, and takes one of `lastSeen`, `notSeen` and `neverSeen: true`, not two: the API answers 400 otherwise. `listAll()` takes `AdvocateListAllParams`.
- `approvals.workflowItems.list()` takes `_page` and `_count` instead of `page` and `count`, which the API never read.
- `leads.activities.list()` accepts `_count` (1 to 100) and `next`, the `Next` of the page before.
- `inbox.conversationTags.list()` takes `_count` typed `ConversationTagPageSize` (1 to 20, default 20) instead of `25 | 50 | 100`, and `_order` typed `ConversationTagOrder`; `ConversationTagListParams` no longer extends `PaginationParams`.
- `inbox.comments.list()` no longer accepts `postlogId` (the API ignored it and returned the whole account's comments); use `inbox.comments.listByPostlog()`.
- `_order` takes only the keys each list sorts by, with an optional direction, instead of any string. Most lists take keys joined by `|`, sorting by each in turn; the API takes any number, and the types take up to three, because four keys of the campaigns list would pass TypeScript's limit on the size of a union. These lists answer 400 for any other key, except the exports list, which answers an empty list: `UserListParams` (`UserOrder`), `CampaignListParams` (`CampaignOrder`), `MessageListParams` and `MessageListAllParams` (`MessageOrder`), `PostListParams` (`PostOrder`), `TagListParams` (`TagOrder`), `ClickListParams` (`ClickOrder`), `ExportListParams` (`ExportOrder`), `WebhookConfigListParams` (`WebhookOrder`) and `LinkListParams` (`created` only). `ConversionTagOrder`, `WebhookLogOrder` and `ConversationTagOrder` (see Added) follow the same rule. The lists that sort by one key take one: `AdvocateListParams`, `DashboardListParams` and `CannedResponseListParams`. `created,0` answers 400 on the users and messages lists.
- `MediaListParams` and `UploadListParams` have no `_order`: the API ignores it, and lists the last modified media and the newest uploads first.
- `CustomCalendarEventListParams._order` is `'created' | 'modified' | 'startDateTime'` instead of `string`. The API answers 400 for any other value, `created,0` included, and always sorts newest first.
- `FolderListParams.orderBy` is `'created' | 'name'` instead of `string`; the API sorts by `created` for any other value.
- `media.uploads.list()` and `listAll()` escape `%` and `+` in `source` as `%25` and `%2B`, because the API decodes `source` once more, which turns `+` into a space and `%` followed by two hex digits into the byte they encode. Pass the URL as the upload was created with it. Two kinds of calls change: a URL encoded beforehand, as the API docs say, no longer matches; and a URL with `+`, or with `%` followed by two hex digits, now matches its upload, which it did not before. A URL without `%` or `+` is sent as before. Each `%` and `+` now counts three bytes toward the 2000 bytes of `source` the API reads, above which it answers 400.
- `IntegrationType` is `'cd' | 'pardot' | 'hubspot' | 'ga' | 'facebook' | 'linkedinAds' | 'salesforce' | 'marketo' | 'proofpoint'`, instead of `'cd' | 'ga' | 'pardot' | 'netresults' | 'mautic' | 'facebook'`.
- `UpdateWebhookConfigParams` has no `isHidden`: the API ignores it on update.
- `publishing.calendar.customEvents.update()` takes the id as its first argument, as every other `update()` does: `update(id, { title })` instead of `update({ id, title })`. `UpdateCustomCalendarEventParams` has no `id`.
- An empty `tags` in `publishing.messages.create()` and `update()` and in `advocacy.stories.create()` and `update()` means no tags: an update removes the tags, and a new message does not take its campaign's. The types of 2.0.0 had no `tags` (see Added), but it passed on a list that JavaScript code gave and sent nothing for an empty one, which kept the tags. Leave `tags` out, or pass `undefined`, to keep them.

#### Fields of results

- Fields the API never sent are removed, or renamed to the key it sends:
  - `LeadActivity.LeadId` is `ContactId`.
  - `Conversation.ProfileName` is removed; `ConversationTagRef.Name` is `Value`; `ConversationAssignment.ItemId` is `Ids`, a `string[]`.
  - `Dashboard.Type` and `Teams` are removed, and `DashboardWidget.X`, `Y`, `Width` and `Height`.
  - `CustomCalendarEvent.Created`, `Modified` and `AccountID` are removed.
  - `Advocate.BoardIds` is removed: the advocate's boards are in `Boards`, as `{ Id, Name }`.
  - `PostlogStats.Likes`, `Shares` and `Comments` are in `EngagementsCommon` as `LikesAdded`, `SharesAdded` and `CommentsAdded`; `MediaClicksAdded`, `DetailExpandsAdded` and `UserFollowsAdded` are removed.
  - `Postlog.Status` has no `failed`: a send that failed is `error`.
  - `WorkflowItemAuthor.Created` is removed.
  - `AdvocateShare.Picture` is removed.
- Fields that the API leaves out or sends as `null` are optional or nullable:
  - `Lead.Name`, `FirstName` and `LastName`, `LeadProfile.Url`, `LeadRemoteLink.RemoteIdentifier` and `LeadActivity.ProfileId` may be `null`; `Lead.RemoteLeads` is optional.
  - Each list of `TargetingPreset` may be `null`.
  - `NotificationSettings.EmailOnNewAssignment`, `EmailOnNoteAdded`, `EmailOnNoteMention`, `EmailOnStatusChange` and `SendDailyEmailReport` are optional.
  - `ExportDetail.LastRunDate` and `LastRunFile` are optional.
  - `DashboardListItem.Name`, `Description`, `CreatedBy` and `CreatorName` may be `null`, and `LinkSharingVisibility` is optional; `DashboardReportData.Entities` is optional.
  - `Conversation.AssigneeId` may be `null`.
  - `Campaign.LastCommentFound` may be `null`.
  - `WorkflowItem.Status` may be `null`: it is on an account without workflows, where `Id`, `StepId` and `WorkflowId` are `''`.
  - `AdvocateShare.Media`, now a `string`, and `EndDateTime` are optional: they come only for a share with media and for a message that is pinned to a board.
  - `FirstComment.Text` and `CampaignId`, and `LinkListItem.MessageId`, `PostlogId` and `CredentialId`, may be `null`.
  - `PostlogStats.LinkClicks` is optional.
  - `Stream.StreamTabId` may be `null`: the stream's tab was deleted. `CredentialId` may be `null` from `updatePosition()`: the API user may no longer use the stream's profile.
  - `Story.Description` and `ModifiedBy`, and `StoryMessage.VideoPreview`, `VideoTitle` and `VideoSubtitle`, may be `null`. `Story.PostlogId` is `null` on a story that is not a repost, instead of optional.
- Fields whose type was wrong have the type the API sends: `FirstComment.ScheduledAt` is a date string instead of a number; `Topic.Used` and `Subscribers` and `Story.PreviewFrame` are numbers instead of strings; `BoardConfig.NotificationsTimeUTC` is a number instead of a string and `SignUpDomains` a string instead of a boolean; `TargetingPreset.Geography` is a list of `{ value, name }` instead of `string[]`; `UserListItem.Role` is a `string` instead of `UserRole`; `DashboardReportData.Data` may be an object; `User.HasBrowserExtension` is `''` on a user just created; `Post.UpdateStatus` is the string `'1'` on a post just created; `AdvocateCustomField.Option` is `{ ID, Value }`, or `{}` when the advocate left the field blank, so check `Option.Value !== undefined` before reading it; `MediaListItem.VideoId` is a number instead of a string; `DashboardListItem.LinkSharingVisibility` is `'none' | 'anyone' | 'anyone_with_password'` instead of `string`; and `ExportDestination.Email` may be a `string[]`.
- `Advocate.Topics` is a list of `{ Id, Name }` instead of topic ids.
- `CalendarResponse.Media` is a map of `CalendarMedia` keyed by media id instead of `unknown[]`; the API never sent a list.
- `WorkflowItem` is a union: an item has exactly one of `PostId`, `MessageId` and `StoryId`. `MessageId` was required, and post and story items do not have it: check `item.MessageId !== undefined` before using it.
- `DashboardWidget` is a union of `DashboardReportWidget` and `DashboardTextWidget`: check `widget.Type === 'report'` before reading `ChartType`, `Source` or the report fields.
- Webhook types follow what each endpoint returns:
  - `events.webhooks.get()`, `create()` and `update()` return `WebhookConfig`, whose `IsEnabled` is a `boolean` instead of a `number`, and whose `Secret` is required. It has no `IsHidden` or `LastExecutionDate`, which these endpoints never sent, and adds `UrlHash`, `AccountId`, `CreatedBy` and `Deleted`.
  - `events.webhooks.list()` and `listAll()` return `WebhookConfigListItem` instead of `WebhookConfig`: `IsEnabled` is `0 | 1`, `LastExecutionDate` is `'-'` for a webhook that never sent a payload, and `Secret` is required. It has no `IsHidden`, which the list never sent.
- `WebhookLogEntry.Payload` is a `string`, the JSON text of the payload as Oktopost sent it, instead of an `{ event, data }` object, which the API never returned: read it with `JSON.parse(entry.Payload)`.
- `Network` adds `TikTok`, `Threads`, `Bluesky` and `WhatsApp`. So does the type of `MessageListItem.Network`, which is `SocialNetwork` now (see below), and an exhaustive `switch` over either with a `never` check stops compiling until it handles them. The same goes for the other types with new members: `PostStatus`, `PostSource`, `MediaType`, `WebhookEventType`, and the `Status` of `Campaign` (`deleted`), `SocialProfile`, `Conversation`, `Postlog` and `ExportDetail` (see Added and Fixed).
- `MessageListItem.Network`, also in `Message`, and `SocialProfile.Network` are `SocialNetwork`, the networks as the API writes them, instead of `Network` and `string`. It has no `YouTube`, which only a parameter may say: compare with `'Youtube'`. A comparison with `'YouTube'`, which was never true, no longer compiles.

#### Errors

- A request that got no response throws `OktopostConnectionError` (extends `OktopostError`) instead of what `fetch` threw, such as Node's `TypeError: fetch failed`. That error is its `cause`, and `code` holds the system error code (`ECONNREFUSED`, `ENOTFOUND`, `UND_ERR_SOCKET`, …) from the error or its `cause`. An error a custom `fetch` throws on its own, an `AbortError` or `TimeoutError` included, is wrapped the same way; only the client's `timeout` gives `OktopostTimeoutError`. Replace checks such as `err instanceof TypeError && err.message === 'fetch failed'` with `err instanceof OktopostConnectionError`, and read `err.code` instead of `err.cause.code`.
- An answer carrying the API's plan rate limit, `Errors.API.RateLimit`, throws `OktopostRateLimitError` with `limit: 'plan'` for any status below 500: for a 429, as before, and now also for any other status below 500 except a redirect, which 2.0.0 threw as the error of the status, such as a plain `OktopostApiError` for a 400. `statusCode` is the status the answer had, and the error still extends `OktopostApiError`. A 5xx stays an `OktopostApiError` whatever its body says. `retryAfter` is set only when the answer sends `Retry-After`. The request is sent again, whatever its method, only when `Retry-After` fits `maxRateLimitWaitMs`, so an answer without the header is thrown at once, as before. Code that detected the plan limit as an `OktopostApiError` whose `errors` carry `API.RateLimit` should check `err instanceof OktopostRateLimitError && err.limit === 'plan'`; in a chain of `instanceof` checks, test `OktopostRateLimitError` before `OktopostApiError`. Code that treats every `OktopostRateLimitError` as a short burst and retries, for example after `(err.retryAfter ?? 1)` seconds, now also receives the plan limit, which may last until the plan's quota resets: check `limit` and `retryAfter` first, and do not assume `statusCode` is 429.
- `OktopostAuthError` extends `OktopostApiError` (it extended `OktopostError`), so a 401 is also `instanceof OktopostApiError`: in a chain of `instanceof` checks, test `OktopostAuthError` before `OktopostApiError`. Its default message is "Unauthorized: the API refused the credentials or access to this resource" instead of "Authentication failed: invalid Account ID or API Key", since the API also answers 401 for a user without access to the account, for an account not in good standing, and for a team or an entity the user may not access.
- Error messages are the API's own text. A 401, 403 or 404 takes its message, `errors` and `codes` from the response body (for example "Could not find user or account", "Your license does not include Publishing", "Integration not found") instead of a fixed text, which remains the default when the body has no message. The body is read within `timeout` instead of being cancelled, so a body that stalls delays the error until `timeout`. For every error answer, the message is the first message the API sent; 2.0.0 took `Errors.API.Error` first, which is the generic text the API appends after the specific reason ("An unexpected error has occurred" after the reason of a 500). Messages are also read from `Errors` sent as `{ Error: '…' }`, as a list or as a list under a key, and from the top-level `Error` of the upload endpoint, where 2.0.0 said "Unknown API error" or "Request failed with status N". Code that matched on the old fixed texts should check the error class, `codes` or `errors` instead.
- `OktopostApiErrors`, the type of `OktopostApiError.errors`, is `Record<string, string | string[] | Record<string, string>> | string[]` instead of `Record<string, Record<string, string>>`: some endpoints send one message per key, a list, or a list under a key. `err.errors?.API` and `err.errors?.Post?.License` no longer compile: use `err.codes` (always keyed by group, then type), `err.messages`, or narrow with `!Array.isArray(err.errors)` and check that the group is an object before reading it.
- An answer with a status outside 2xx throws `OktopostApiError`, or the subclass of its status, also when its body is not JSON. 2.0.0 threw a plain `OktopostError` when the body was not JSON, such as the HTML page a proxy or load balancer sends with a 502. The message is the same as before, "Failed to parse JSON response …" with the status and up to 200 characters of the body; `messages` is empty, and `errors` and `codes` are `undefined`. A 2xx whose body is not JSON still throws a plain `OktopostError`, and a 4xx or 5xx whose body cannot be read, because the connection breaks or the body stalls, still throws `OktopostResponseBodyError` or `OktopostTimeoutError` with the status as its `statusCode`, except for a 401, 403, 404 or 429, which keeps its own class. Code that takes an `OktopostApiError` for a refusal by the API should check that `messages` is not empty, and not read a 5xx after a POST, PUT or DELETE as "nothing was saved".
- A `fetch` that resolves to something without a numeric `status` or a `text()` method, such as a mock that was given no answer, or whose `text()` resolves to something other than a string, such as the parsed JSON, throws `OktopostConfigError`, and the request, which may have gone out, is not sent again. 2.0.0 threw a `TypeError` for `undefined` and for a `text()` that gives no string, and an `OktopostResponseBodyError` for a stub without `text()`, in each case after it had sent a GET again up to `maxRetries` times, and accepted a stub without `text()` for a 401, 403, 404 and 429. Return a real `Response`, or give the stub a `text()` that resolves to the JSON text.
- `errors` and `codes` are `undefined` when the API sent them empty (`Errors: []`, as for an unknown route) instead of `[]`.
- A 429 takes its message from the first message the API sent, then the plain-text body. A JSON 429 body without any message gives "Too Many Requests" instead of the raw JSON text.
- `OktopostApiError`'s constructor takes an options object as its third parameter, `new OktopostApiError(message, statusCode, { errors, codes, messages, cause, requestId })`, instead of `errors`: wrap the old argument as `{ errors }`. `OktopostAuthError`, `OktopostPermissionError` and `OktopostNotFoundError` take `(message?, options?)`.
- `OktopostApiError.fromResponse()` and `OktopostRateLimitError.fromResponse()` are removed: the client builds these errors from the responses it reads. Code that builds an error to test its own handling uses the constructors: `new OktopostApiError(message, statusCode, { errors, codes })`, `new OktopostNotFoundError(message, { errors })` and `new OktopostRateLimitError(message, { statusCode, limit, retryAfter, errors })`.

#### Client options

- The constructor throws `OktopostConfigError` (extends `OktopostError`) instead of `Error` for a missing `accountId` or `apiKey`, and instead of a `TypeError` when called without a config. It now checks the other options too, with `null` and `undefined` counting as not set, and these inputs, which 2.0.0 accepted, throw:
  - `timeout` that is not a finite number from 1 to 2147483647: `0`, negative numbers, `NaN`, `Infinity` and larger numbers, which Node.js timers fire after 1 ms, so 2.0.0 timed out every request at once; and non-numbers such as `'30000'`, which 2.0.0 coerced. Fractions are accepted.
  - `maxRetries` that is not a whole number, 0 or more: negative numbers (2.0.0 never retried), fractions, `NaN` and `Infinity` (2.0.0 retried without limit), and non-numbers such as `'3'`.
  - `maxRateLimitWaitMs` that is negative, `NaN` or not a number, which 2.0.0 treated as "never wait": use `0` instead. Fractions and `Infinity` are accepted; the wait is still capped at 2147483647 ms.
  - `region` other than `'us'` or `'eu'` when `baseUrl` is not set, such as `'EU'` or `''` (2.0.0 failed every request with a `TypeError` from `new URL`). With `baseUrl` set, `region` is ignored, as before.
  - `baseUrl` that is not an absolute `http` or `https` URL, or that carries a user name, a password, a query, a fragment or white space (2.0.0 failed every request or sent it to the wrong path, such as `/v2%20/me` for a trailing space).
  - `accountId` or `apiKey` that starts or ends with white space, such as the line break at the end of a file the key is read from (2.0.0 sent it as part of the credentials).
  - `baseUrl` with plain `http` on a host other than `localhost`, `127.0.0.1` and `[::1]`, such as `http://api.oktopost.com/v2` (2.0.0 sent the API key unencrypted with every request). Use `https`; a local mock server or proxy on this machine may keep `http`.
  - `fetch`, `onRequest` or `onResponse` that is not a function (2.0.0 failed at the first request), and `retryWritesOnServerError` that is not a boolean.

#### Requests

- The clients of one account and `baseUrl` in a process share one throttle (README, Retry & Rate Limiting), whatever API key each uses. 2.0.0 throttled each client alone, so a process that built a client per call, or several clients of one account, sent as fast as it asked and could reach the API's block (15 minutes after 120 calls in 5 seconds from one API user or IP address). Calls of such clients now wait for each other: a bulk job that runs several clients of one account in parallel takes longer, at most 50 calls per second and 102 in 6 s between them. A client that should keep a throttle of its own, as in 2.0.0, takes `shareThrottle: false` (see Added). In a test suite, where the clients of one account share the throttle across tests too:
  - With real timers, a call can start up to 20 ms after it is made, behind a call an earlier test made on the account, and after 102 calls within 6 s it waits until the oldest leaves the window. A test that expects its `fetch` to have started within a few turns of the event loop should wait for it on real time instead. A call a test leaves unawaited can be sent during a later test, through the `fetch` that test installs.
  - Under fake timers, the second call on an account waits 20 ms of fake time, also when it comes from another client, so a test whose code builds a client per call and makes two calls never finishes the second unless it advances the clock (`advanceTimersByTimeAsync(20)`), also when the fake timers leave `performance` real. Each fake clock that replaces `performance` or `setTimeout` (`useFakeTimers()` replaces both by default in jest and vitest) starts with an empty throttle: the real clock and earlier fake clocks do not hold its calls, calls still waiting on the real clock go out on real timers, and a call left waiting when a test removes its fake clock is never sent.
  - `shareThrottle: false` on the test's clients removes these effects across clients; the calls of one client are spaced as in 2.0.0.
- `POST`, `PUT` and `DELETE` requests are no longer sent again after a 5xx answer, a 5xx whose body read timed out included: the API can answer 5xx after it saved the write, so a second send could repeat it (create a second post, run an integration action twice). `GET` requests are retried as before. Set `retryWritesOnServerError: true` to retry writes after a 5xx when every write the client sends is safe to repeat. A write is still sent again when the connection was never opened, and after any rate-limit answer (`OktopostRateLimitError`, a 429 or the plan limit) whose `Retry-After` fits `maxRateLimitWaitMs`.
- The client follows no redirect: a 3xx throws `OktopostApiError`, "POST /campaign/… was answered with a redirect (status 301), which the client does not follow: check baseUrl", and is not sent again, whatever the method. 2.0.0 followed it, as `fetch` does by default: a POST answered with a 301, 302 or 303 went on as a GET without its parameters, so an update could resolve although nothing was updated, and one answered with a 307 or 308 was sent on to the new address with its parameters, on another host too. If your `baseUrl` is an address that redirects, set it to the one it leads to. A custom `fetch` receives `redirect: 'manual'` and must pass it on: a response whose `redirected` is `true` throws `OktopostConfigError`, "The fetch that sent POST /campaign/… followed a redirect: it must pass redirect: 'manual' on. Check baseUrl as well", whatever its status, and the call is not sent again.
- A request parameter the SDK cannot send throws `OktopostArgumentError` (extends `OktopostError`) before anything is sent, with a message naming it, such as "Cannot send params.startDateTime of POST /post, which is a Date: pass the date string or Unix time the parameter's type names". Strings, finite numbers, bigints, booleans, and arrays and plain objects of those are sent, and `null` and `undefined` left out, as before. Everything else throws, for a nested value and for the parameters object of every method: a `Date`, `Map`, `Set`, `URL`, Promise or other object that is not a plain object or an array, which 2.0.0 dropped without sending anything for it; a class instance, whose own fields 2.0.0 sent; and a symbol, a function, `NaN` or `Infinity`, which 2.0.0 sent as text. Pass a date as the string or Unix time the parameter's type names, and spread a class instance into a plain object (`{ ...params }`). An array in place of the parameters object throws too, which 2.0.0 sent under its indexes (`0=a`), and so do `false`, `0` and `''` there, which 2.0.0 took for no parameters, and an object or array that contains itself, for which 2.0.0 threw a `RangeError`.
  - A string with a lone surrogate (not well-formed Unicode) throws the same way, on the query string and in the body, as a nested value and as an object key. The error names the parameter without quoting the string, which can contain a password. 2.0.0 sent U+FFFD in its place, a different value, without an error. A surrogate pair, such as an emoji, is sent as before.
  - The `publishing.calendar.get()` `filters` and the `integrations.executeAction()` payload, which the SDK sends as JSON text, follow the same rules for a number that is not finite, a function, a symbol, and an object that is not an array, a plain object or one with `toJSON`, such as a `Map` or `Set`: `JSON.stringify` wrote `null` for the number, left the function out and wrote `{}` for the `Map`, so the API got a different value without an error. A valid `Date` there is still sent as its ISO text. Invalid dates and `toJSON` results that would silently remove or change the supplied value throw before sending. 2.0.0 wrote a lone surrogate there as `\udXXX`, which the API cannot read, so it took the whole value as `null`: the calendar ignored every filter, and the action was refused with a 400, "Invalid payload JSON". A `filters` value that has no JSON form, such as one holding a bigint or itself, throws `OktopostArgumentError` too, as the payload does.
- An id that a method puts in its path throws `OktopostArgumentError` before anything is sent when it is `''`, `'.'` or `'..'`, a string with a lone surrogate (not well-formed Unicode), or anything but a string, a finite number or a bigint. The message names the value's kind and the path, such as "Cannot build the request path /campaign/{}: the value is undefined: pass a non-empty string, a finite number or a bigint". 2.0.0 sent all of these. `''` and `'.'` dropped the id: `publishing.campaigns.delete('')` sent `DELETE /v2/campaign/`, and `publishing.posts.changeCampaign('.', …)` sent `POST /v2/post/change-campaign`. `'..'` also dropped the segment before it: `publishing.campaigns.delete('..')` sent `DELETE /v2/`. A lone surrogate was sent as U+FFFD, which names another id. `undefined`, `null`, `NaN`, `Infinity` and booleans were sent as text (`/v2/campaign/undefined`), an array joined with commas (`/v2/campaign/a,b`), and any other object as its `toString()` text (`/v2/campaign/[object%20Object]`, or a `Date`'s long date text), and a symbol threw a `TypeError`. A finite number or a bigint is still sent as its digits: `get(42)` requests `/v2/campaign/42`.
- A boolean parameter is sent as `1` or `0` instead of as the word `true` or `false`, on the query string and in the body, at any depth, and in calls through `client.getHttpClient()` too. Every endpoint reads `1` as yes and `0` as no, so the methods that took a boolean in 2.0.0 do what they did; a test that checks the URL or the body of such a request must expect the digit. A parameter that the SDK sends as JSON text, such as the calendar's `filters`, keeps its booleans.
- `publishing.calendar.customEvents.get()` and `delete()`, `approvals.workflowItemNotes.list()` and `publishing.postLog.listByPost()` send their id on the query string, and check it by the same rule before anything is sent, apart from `'.'` and `'..'`, which are sent as they are. The message names the argument and the request, such as "Cannot send postId of GET /postlog: the value is an empty string: pass a non-empty string, a finite number or a bigint". 2.0.0 sent `''` as an empty value (`?postId=`), left the id out for `undefined`, `null` and a `Date`, sent `NaN`, `Infinity`, booleans and a symbol as text (`?postId=Symbol%28s%29`), an array as `postId[]` values and an object as `postId[key]` values, and replaced a lone surrogate with U+FFFD. `customEvents.delete()` sent these in the body rather than the query string (see Fixed). The same check covers the id of `customEvents.update()`, the `boardId` of `advocacy.advocates.delete()` and the `leadId` of `leads.activities.delete()`.
- `BaseHttpClient.put(path, params)` and `delete(path, params)` (reached through `client.getHttpClient()`) send `params` on the query string instead of a form body. The API never read a PUT or DELETE body (except on `/calendar/custom-events`), so calls that passed parameters this way now take effect. To send a form body with a PUT, call `request('PUT', path, { body })`. For PUT and DELETE, the `onRequest` hook now sees the parameters in `url`, and `body` is `undefined`.
- `BaseHttpClient` (reached through `client.getHttpClient()`) throws `OktopostArgumentError` before anything is sent when a `path` does not start with `/`. 2.0.0 appended the path to `baseUrl` as it was: with the default `baseUrl`, `get('me')` requested `/v2me`; after a `baseUrl` ending in `/` it reached the intended path; and after a `baseUrl` that is only an origin without a trailing `/`, such as `https://proxy.example.com`, it went to another host (`https://proxy.example.comme`) with the `Authorization` header. Write the path with its leading `/`, as in `get('/me')`.

#### Hooks

- `onRequest` no longer receives the `Authorization` header in `headers`: it carries the API key, which a hook that logs what it gets would log. The other headers (`Accept`, `User-Agent`, and `Content-Type` with a body) are there as before. A hook that told clients apart by it can close over its own label instead.
- `onResponse` receives its own copy of the parsed body, and the call's result and error are settled before the hook runs. 2.0.0 handed the hook the object the call then returned and judged: setting `Result` to `false` in it turned a success into an error, and changes to its fields reached the caller. Change the result after the call returns instead.
- `onResponse` is called for every response whose body was read, whatever its status: now also for a 401, 403, 404 or 429, and for a body that is not JSON, such as a gateway's HTML error page or an empty body, whose `body` is then the text. 2.0.0 skipped those, so a hook that counts or logs responses now sees more calls. An error the hook throws for one of them fails the call with `OktopostHookError`, as for any other response, instead of the error of the status. An attempt that got no response (a timeout before the headers, an `OktopostConnectionError`), or whose body could not be read, still does not reach `onResponse`: the error the call throws, or the next attempt's `onRequest`, shows it.
- `OktopostRequestInfo` and `OktopostResponseInfo` have a required `attempt` (see Added). Code that builds these objects itself, such as a test that calls its own hook, must set it.

#### Webhook deliveries

- `constructEvent()` and `WebhookEvent` are removed from `oktopost/webhooks`. Oktopost never sent the `{ event, timestamp, webhookId, data }` object they described: a delivery's body is a JSON array of payloads, without the event name or a timestamp. Use `constructEvents(rawBody, signature, secret)`, which returns that array, and loop over it. It throws `OktopostWebhookSignatureError` instead of `Error('Invalid webhook signature')`.
- `verifyWebhookSignature()` returns `false` for a signature in uppercase hex; Oktopost sends lowercase. Where 2.0.0 threw, it now returns `false`: for a missing header (`undefined` or `null`) and a header given as an array, which threw a `TypeError`, and for a `null` or numeric body, which threw a `TypeError` or a `RangeError`. It throws `OktopostConfigError` for an empty or missing secret (see Fixed).

#### Results and names, method by method

What each method that changes resolves to, in 2.0.0 and in 3.0.0.

| Method                                                | 2.0.0                                                                                 | 3.0.0                                                                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `account.cnames.delete()`                             | `BaseApiResponse`                                                                     | `void`                                                                          |
| `account.cnames.list()`                               | `PaginatedApiResponse<Cname>`                                                         | `Page<Cname>`                                                                   |
| `account.conversionTags.list()`                       | `PaginatedApiResponse<ConversionTag>`                                                 | `Page<ConversionTag>`                                                           |
| `account.socialProfiles.delete()`                     | `BaseApiResponse`                                                                     | `SocialProfile`                                                                 |
| `account.socialProfiles.list()`                       | `PaginatedApiResponse<SocialProfile>`                                                 | `Page<SocialProfile>`                                                           |
| `account.socialProfiles.listTargetingPresets()`       | `PaginatedApiResponse<TargetingPreset>`                                               | `Page<TargetingPreset>`                                                         |
| `account.teamEntities.create()` (2.0.0: `add()`)      | `BaseApiResponse`                                                                     | `void`                                                                          |
| `account.teamEntities.delete()` (2.0.0: `remove()`)   | `BaseApiResponse`                                                                     | `void`                                                                          |
| `account.teams.delete()`                              | `BaseApiResponse`                                                                     | `void`                                                                          |
| `account.teams.list()`                                | `PaginatedApiResponse<Team>`                                                          | `Page<Team>`                                                                    |
| `account.users.delete()`                              | `BaseApiResponse`                                                                     | `void`                                                                          |
| `account.users.list()`                                | `PaginatedApiResponse<UserListItem>`                                                  | `Page<UserListItem>`                                                            |
| `advocacy.advocates.bulkInvite()`                     | `BulkInviteAdvocatesResponse`, with `Result`; `Errors` only when an entry was refused | `BulkInviteAdvocatesResponse`: `Users` and `Errors`, `[]` when none was refused |
| `advocacy.advocates.delete()`                         | `BaseApiResponse`                                                                     | `void`                                                                          |
| `advocacy.advocates.invite()`                         | `InviteAdvocatesResponse`, with `Result`                                              | `InviteAdvocatesResponse`: `Users`                                              |
| `advocacy.advocates.list()`                           | `PaginatedApiResponse<AdvocateListItem>`                                              | `Page<AdvocateListItem>`                                                        |
| `advocacy.boardMessages.create()` (2.0.0: `add()`)    | `BaseApiResponse`                                                                     | `void`                                                                          |
| `advocacy.boardMessages.delete()` (2.0.0: `remove()`) | `BaseApiResponse`                                                                     | `void`                                                                          |
| `advocacy.boards.list()`                              | `PaginatedApiResponse<Board>`                                                         | `Page<Board>`                                                                   |
| `advocacy.stories.delete()`                           | `BaseApiResponse`                                                                     | `void`                                                                          |
| `advocacy.stories.list()`                             | `PaginatedApiResponse<Story>`                                                         | `Page<StoryListItem>` with `Count` and `Offset`                                 |
| `advocacy.stories.listAll()`                          | yields `Story`                                                                        | yields `StoryListItem`                                                          |
| `advocacy.topics.create()`                            | `Topic`                                                                               | `BoardTopic \| null`                                                            |
| `advocacy.topics.delete()`                            | `BaseApiResponse`                                                                     | `void`                                                                          |
| `advocacy.topics.list()`                              | `PaginatedApiResponse<Topic>`                                                         | `Page<Topic>`                                                                   |
| `advocacy.topics.update()`                            | `Topic`                                                                               | `BoardTopic`                                                                    |
| `analytics.clicks.list()`                             | `PaginatedApiResponse<Click>`                                                         | `Page<Click>`                                                                   |
| `analytics.dashboards.getReportData()`                | `DashboardReportData`, with `Result` at runtime                                       | `DashboardReportData`                                                           |
| `analytics.dashboards.list()`                         | `DashboardListResponse`, a `PaginatedApiResponse<DashboardListItem>`                  | `DashboardListResponse`, a `Page<DashboardListItem>` with `TotalUnfiltered`     |
| `analytics.exports.list()`                            | `{ Exports: ExportItem[]; Total: number }`                                            | `Page<ExportItem>`: the exports are in `Items`                                  |
| `approvals.workflowItemNotes.create()`                | `BaseApiResponse`                                                                     | `WorkflowItemNote`                                                              |
| `approvals.workflowItemNotes.list()`                  | `WorkflowItemNoteListResponse`, with `Result` at runtime                              | `WorkflowItemNoteListResponse`: `Authors` and `Notes`                           |
| `approvals.workflowItems.approve()`                   | `WorkflowItem`                                                                        | `WorkflowItem \| undefined`                                                     |
| `approvals.workflowItems.delete()`                    | `BaseApiResponse`                                                                     | `void`                                                                          |
| `approvals.workflowItems.list()`                      | `WorkflowItemListResponse`, with `Result` at runtime                                  | `WorkflowItemListResponse`, a `Page<WorkflowItem>` with `Authors` and `Steps`   |
| `approvals.workflowItems.reject()`                    | `WorkflowItem`                                                                        | `WorkflowItem \| undefined`                                                     |
| `approvals.workflowSteps.get()`                       | `WorkflowStep`, with `Result` at runtime                                              | `WorkflowStep`                                                                  |
| `approvals.workflows.get()`                           | `Workflow`, with `Result` at runtime                                                  | `WorkflowDetail`                                                                |
| `events.webhookLog.list()`                            | `PaginatedApiResponse<WebhookLogEntry>`                                               | `Page<WebhookLogEntry>`                                                         |
| `events.webhooks.delete()`                            | `BaseApiResponse`                                                                     | `void`                                                                          |
| `events.webhooks.list()`                              | `PaginatedApiResponse<WebhookConfig>`                                                 | `Page<WebhookConfigListItem>`                                                   |
| `events.webhooks.listAll()`                           | yields `WebhookConfig`                                                                | yields `WebhookConfigListItem`                                                  |
| `inbox.cannedResponses.list()`                        | `PaginatedApiResponse<CannedResponse>`                                                | `Page<CannedResponse>`                                                          |
| `inbox.conversationTags.delete()`                     | `BaseApiResponse`                                                                     | `void`                                                                          |
| `inbox.conversationTags.list()`                       | `PaginatedApiResponse<ConversationTag>`                                               | `Page<ConversationTag>`                                                         |
| `inbox.conversationTags.update()`                     | `BaseApiResponse`                                                                     | `void`                                                                          |
| `inbox.conversations.addNote()`                       | `ConversationTimelineEntry`                                                           | `ConversationNote`                                                              |
| `inbox.conversations.createSalesforceCase()`          | `BaseApiResponse`                                                                     | `void`                                                                          |
| `inbox.conversations.getTimeline()`                   | `ConversationTimelineEntry[]`                                                         | `ConversationTimeline`                                                          |
| `inbox.conversations.list()`                          | `ConversationListResponse`                                                            | `Page<Conversation>`                                                            |
| `inbox.conversations.reply()`                         | `BaseApiResponse`                                                                     | `void`                                                                          |
| `inbox.conversations.updateStatus()`                  | `BaseApiResponse`                                                                     | `void`                                                                          |
| `leads.activities.delete()`                           | `BaseApiResponse`                                                                     | `void`                                                                          |
| `leads.activities.list()`                             | `PaginatedApiResponse<LeadActivity>`                                                  | `LeadActivityListResponse`: `Items` and `Next`                                  |
| `leads.leads.delete()`                                | `BaseApiResponse`                                                                     | `void`                                                                          |
| `leads.leads.list()`                                  | `PaginatedApiResponse<Lead>`                                                          | `Page<Lead>`                                                                    |
| `leads.links.replace()`                               | `BaseApiResponse`                                                                     | `void`                                                                          |
| `me()`                                                | `MeResponse`, with `Result`                                                           | `MeResponse`: `User` and `Account`                                              |
| `media.folders.delete()`                              | `BaseApiResponse`                                                                     | `void`                                                                          |
| `media.folders.list()`                                | `PaginatedApiResponse<Folder>`                                                        | `Page<Folder>`                                                                  |
| `media.media.delete()`                                | `BaseApiResponse`                                                                     | `void`                                                                          |
| `media.media.list()`                                  | `PaginatedApiResponse<MediaListItem>`                                                 | `Page<MediaListItem>`                                                           |
| `media.uploads.list()`                                | `PaginatedApiResponse<Upload>`                                                        | `Page<Upload>`                                                                  |
| `media.uploads.validateVideo()`                       | `Record<string, VideoValidation>`                                                     | `Record<string, VideoValidation> \| null`                                       |
| `publishing.calendar.customEvents.delete()`           | `BaseApiResponse`                                                                     | `void`                                                                          |
| `publishing.calendar.customEvents.list()`             | `PaginatedApiResponse<CustomCalendarEvent>`                                           | `Page<CustomCalendarEvent>`                                                     |
| `publishing.calendar.get()`                           | `CalendarResponse`, with `Result`                                                     | `CalendarResponse`                                                              |
| `publishing.campaigns.create()`                       | `Campaign`                                                                            | `CreatedCampaign`                                                               |
| `publishing.campaigns.delete()`                       | `BaseApiResponse`                                                                     | `void`                                                                          |
| `publishing.campaigns.list()`                         | `PaginatedApiResponse<CampaignListItem>`                                              | `Page<CampaignListItem>`                                                        |
| `publishing.links.list()`                             | `PaginatedApiResponse<LinkListItem>`                                                  | `Page<LinkListItem>`                                                            |
| `publishing.links.update()`                           | `LinkListItem`                                                                        | `LinkRecord`                                                                    |
| `publishing.messages.delete()`                        | `BaseApiResponse`                                                                     | `void`                                                                          |
| `publishing.messages.list()`                          | `PaginatedApiResponse<Message>`                                                       | `Page<MessageListItem>`                                                         |
| `publishing.messages.listAll()`                       | yields `Message`                                                                      | yields `MessageListItem`                                                        |
| `publishing.posts.delete()`                           | `BaseApiResponse`                                                                     | `void`                                                                          |
| `publishing.posts.list()`                             | `PaginatedApiResponse<Post>`                                                          | `Page<Post>`                                                                    |
| `publishing.tags.delete()`                            | `BaseApiResponse`                                                                     | `void`                                                                          |
| `publishing.tags.list()`                              | `PaginatedApiResponse<Tag>`                                                           | `Page<Tag>`                                                                     |
| `streams.streams.delete()`                            | `BaseApiResponse`                                                                     | `void`                                                                          |
| `streams.streams.list()`                              | `Stream[]`                                                                            | `Page<Stream>`                                                                  |
| `streams.tabs.delete()`                               | `BaseApiResponse`                                                                     | `void`                                                                          |
| `streams.tabs.list()`                                 | `PaginatedApiResponse<StreamTab>`                                                     | `Page<StreamTab>`                                                               |

### Added

- `account.integrations.list()` and `listAll()` also take the explicit filter `{ type: 'slack' }`. Only `IntegrationListItem.Type` and the filter include `'slack'`. The unfiltered list omits Slack integrations.

#### Methods and parameters

- `account.integrations`: `list(params?)`, `listAll(params?)`, `get(id, { withAssets }?)`, `create(params)`, `update(id, params)` and `delete(id)`, and `executeAction(id, actionName, payload?)`, which runs an action of an integration, such as `lead.create` on Salesforce, sends `payload` as JSON text and resolves to what the action returned. `create()` takes the types the API creates, `cd`, `ga`, `facebook` and `linkedinAds`, and the API updates only integrations of these types. `create()` and `update()` send each entry of `settings` as its own parameter, which is how the API reads them, and throw `OktopostArgumentError` for `settings` that are not a plain object. Types `Integration`, `IntegrationListItem`, `IntegrationAssets`, `IntegrationStatus`, `IntegrationState`, `IntegrationGetParams`, `IntegrationListParams`, `IntegrationSettings`, `CreateIntegrationParams`, `UpdateIntegrationParams` and `IntegrationActionResult`.
- `events.webhookEvents.list()`, the events a webhook may subscribe to, and `get(event)`, a sample payload of the event (`WebhookEventSample`). The sample of an inbox event is a list, one payload per item type.
- `advocacy.advocates.update(id, params)`: changes a board advocate's role, custom field answers, or both, and resolves to the `Advocate`. `UpdateAdvocateParams` needs `role` or `customFields`, since the API answers 400 to neither; an empty answer clears an optional field, and fields left out keep their answer. After a 400 the role may already be changed.
- `advocacy.advocates.bulkUpdate(params)`: updates up to 100 advocates of a board and resolves to `{ Users, Errors }`, the advocates updated and the entries the API refused, by their 1-based index (`[]` when it refused none). An entry refused with "Role updated, but failed to update custom fields" has its new role.
- `advocacy.advocates.listCustomFields(boardId)`: the custom fields of a board with their options, the ids `customFields` takes.
- `media.media.update(id, { folderId })` moves a media item to a folder, or to the root with `folderId: ''`, and leaves it where it is without `folderId`; `media.media.create()` takes `folderId`.
- `inbox.comments.listByPostlog(postlogId, { beforeDate, beforeCommentId }?)`. The API pages it only for X; both comment methods are marked deprecated, as the API marks `/v2/comments`.
- `beforeDate` and `beforeActivityId`, passed together, on `inbox.comments.list()`: the comments older than the ones received. A call returns at most 100.
- `listAll()` on `account.cnames`, `account.conversionTags`, `account.socialProfiles`, `streams.streams`, `streams.tabs`, `events.webhookLog`, `media.folders` and `publishing.calendar.customEvents`, and `account.socialProfiles.listAllTargetingPresets(id)`. `events.webhookLog.listAll()` sorts by the `_order` given, then by `created,0` and `id,0` unless `_order` already names them, so that entries that tie, such as the entries of one delivery, which share `Created`, keep one order from page to page.
- Paging params on lists that had none: `_page` and `_count` on `account.cnames.list()` (`CnameListParams`), and `_page`, `_count` and `_order` on `account.conversionTags.list()` (`ConversionTagListParams`, `ConversionTagOrder`), `account.socialProfiles.list()`, `streams.streams.list()`, `streams.tabs.list()` (`StreamTabListParams`), `events.webhookLog.list()` (`WebhookLogListParams`, `WebhookLogOrder`), `advocacy.stories.list()` and `advocacy.topics.list()`. `StreamListParams` adds `streamTabId`.
- `_count` takes every page size the API accepts: 10 on `analytics.clicks`; 10, 12 and 30 on `media.media`; 1 to 200 on `publishing.campaigns`; 1 to 100 on `publishing.posts` and `media.uploads`; 1 to 1000 on `publishing.tags`; any size on `analytics.dashboards` and `inbox.cannedResponses`.
- `advocacy.advocates.list()` and `listAll()` take `q` (name or email), and with `boardId` `role`, `customFields`, `leaderboard`, `sharesPeriod`, `shareAmountOperator` and `shareAmountValue`, and `_count` from 1 to 100. `email` is deprecated: the API reads it only without `q`, and matches the name as well.
- `advocacy.stories.list()` and `listAll()` take `status`, `approveStatus`, `createdBy`, `topicIds`, `tagIds`, `isFeatured`, `isRepost` and `q`.
- `tags`, a list of tag names, on `publishing.messages.create()` and `update()` and `advocacy.stories.create()` and `update()`. Send `tags` or `tagIds`: the API answers 400 to both non-empty. `tags: []` means no tags: it removes the tags on an update, and a new message does not take its campaign's.
- `publishing.messages.update()` takes `media`, `title` and `tagIds`; `''` removes the message's media or tags.
- `publishing.posts.list()` and `listAll()` take `withPostlogs`, `withMessages`, `withCampaigns` and `withTags`, which add `Postlogs`, `Message` and `Campaign` (with `Tags`) to each post. The API attaches `Campaign` for at most 15 of a page's campaigns and `Message` for at most 25 of its messages; the posts of the others come without them.
- `postlogs` in `PostGetParams`: `publishing.posts.get(id, { postlogs: 1 })` returns the post's sends, successful and failed, in `Post.Postlogs`.
- `language` on `inbox.conversations.list()`: ISO 639 codes separated by commas, `und` for conversations with no detected language.
- `publishing.calendar.get()` filters `campaignTags`, `messageTags`, `teams`, `hasFirstComment`, `promotion` and `showArchived`.
- `language` (`UserLanguage`) on `account.users.create()` and `update()`.
- `includeIsAdvocateAttached` on `account.socialProfiles.list()`, which the API docs do not list: it adds `IsAdvocateAttached` to each profile.
- `url` in `WebhookConfigListParams`: `events.webhooks.list({ url })` finds the webhooks at exactly that URL, hidden ones included, and with `event`, the one for that event.

#### Client and calls

- Per-call options, the exported type `CallOptions` (`{ signal?, timeout? }`, either may be `undefined`, so an optional value can be passed on as it is under `exactOptionalPropertyTypes`): an optional last argument of every resource method, `me()`, and `BaseHttpClient.get`, `post`, `put` and `delete`, which take it third, after the query or body; `request()` takes `signal` and `timeout` in its `RequestOptions`, whose `query` and `body` may now be `undefined` too. A `listAll()` sends every page with them.
  - `signal` aborts the call: its wait for the client throttle, the request in flight and its body read, and the waits before a retry or for `Retry-After`. The call rejects with `OktopostAbortError` and is not sent again; a signal that has already aborted rejects before anything is sent, `onRequest` included. A `listAll()` stops at its next page. For a deadline on the whole call, retries and waits included, pass `AbortSignal.timeout(ms)`.
  - `timeout` replaces the client's `timeout` for each attempt of that call, by the same rule: a number from 1 to 2147483647. An invalid one, a `signal` that is not an `AbortSignal`, or options that are not an object, throws `OktopostConfigError` before anything is sent; `undefined` and `null` count as not set.
- `BaseHttpClient.request(method, path, { query, body })`, with the exported types `HttpMethod` and `RequestOptions`. A GET with a body throws `OktopostArgumentError`.
- `retryWritesOnServerError` client option (default `false`).
- `shareThrottle` option, default `true`. `false` gives the client a throttle of its own instead of the one the clients of its account and `baseUrl` share, with the same spacing and rates, as in 2.0.0: for a test suite whose clients of one account must not wait for each other, or for calls that something else already throttles. There is no option to turn the throttle off. The constructor throws `OktopostConfigError` when it is not a boolean.
- Every optional field of `OktopostConfig` takes `undefined`, so a setting that may be missing can be passed on as it is under TypeScript's `exactOptionalPropertyTypes`, as in `baseUrl: process.env.OKTOPOST_BASE_URL`. `undefined` counts as not set, as before.
- `attempt` on what `onRequest` and `onResponse` receive (`OktopostRequestInfo`, `OktopostResponseInfo`): 1 for the first send of a call, then 2, 3 and so on for each time it is sent again.
- `"sideEffects": false` in `package.json`, so bundlers can drop what an app does not import.

#### Errors

- Exported errors `OktopostConnectionError` (`code`, `cause`, `requestNotSent`), `OktopostArgumentError` and `OktopostConfigError`, and types `OktopostApiCodes`, `OktopostErrorOptions` and `OktopostApiErrorOptions`. `OktopostError`, `OktopostTimeoutError`, `OktopostResponseBodyError` and `OktopostHookError` take `requestId` in their options.
- `OktopostArgumentError` (extends `OktopostError`): the SDK refused an argument of the call and sent nothing, so a write did not run. The cases are listed under Breaking, Requests.
- `OktopostConnectionError.requestNotSent`: `true` when the connection was never opened (`ECONNREFUSED`, `ENOTFOUND`, `EAI_AGAIN` or `UND_ERR_CONNECT_TIMEOUT`), so the request cannot have run, and `false` for every other failure, an unknown one included, after which a write may have been saved. It is the rule by which the client sends a write again. With `retryWritesOnServerError` it speaks of the last attempt only: an earlier one may have saved the write.
- `OktopostAbortError` (extends `OktopostError`, not `OktopostTimeoutError`): `cause` is the signal's `reason`, and `statusCode` and `requestId` are set when the response headers had arrived. A signal that aborts after the request was sent does not undo it: the API may still run it, so a POST, PUT or DELETE may have saved its write.
- `requestId` on every error built from a response: the `X-Trace-ID` header the API gave the request, which Oktopost support can look up.
- `OktopostApiError.codes`: the response's `Codes`, the numeric code of each message keyed like `errors`, such as `{ Post: { License: 30004 } }`.
- `OktopostApiError.messages`: every message the response carried, in order, those in `Errors` and the top-level `Error` alike; `message` is `messages[0]` when there is one. It is empty when the body carried none, such as the page of a proxy or load balancer.

#### Webhook deliveries

- `constructEvents(rawBody, signature, secret)` in `oktopost/webhooks`: verifies a delivery and returns its payloads, a `T[]` (`Record<string, unknown>[]` by default). A verified body that is not a JSON array throws `OktopostError`; when the body is not UTF-8 or not JSON at all, the decoding or parse error is its `cause`.
- `OktopostWebhookSignatureError` (extends `OktopostError`) in `oktopost/webhooks`, thrown by `constructEvents()` when the signature header is missing, is an array, is not 40 lowercase hex digits or does not match the body. The two entry points share one `OktopostError` class within a module format, so `instanceof OktopostError` holds for errors from `oktopost/webhooks` when both entries are imported, or both required; the ESM and CommonJS builds each have their own copy of the class.
- `verifyWebhookSignature()` and `constructEvents()` take the body as any `Uint8Array`, a `Buffer` included, and the header as `string | string[] | null | undefined`, so `req.headers['x-oktopost-secret']` and `request.headers.get('x-oktopost-secret')` are passed as they are. Their declarations no longer name `Buffer`.
- `WebhookEventType` adds `nativePostAdded` and `newClick`. The events a new webhook may no longer subscribe to, which Oktopost still delivers to the webhooks that did, are also named by the exported type `DeprecatedWebhookEventType`: `newConversation`, `conversationUpdated`, `conversationStatusUpdated`, `newNoteOnConversation` and `newAssignment`.

#### Types and documentation

- `Page<T>`, what a list resolves to: `Items` and `Total`.
- `Flag`, `boolean | 0 | 1`, the type of every yes/no parameter: those typed `0 | 1` in 2.0.0 also take a boolean, and those typed `boolean` also take `0` and `1`. What `account.notifications.get()` returns can be passed to `update()` as it is.
- `SocialNetwork`, the networks as the API writes them; `Network`, what a parameter takes, is `SocialNetwork` with `YouTube`.
- Every optional field of a parameter type, and of the options that the error classes take, takes `undefined`, so a value that may be missing can be passed on as it is under `exactOptionalPropertyTypes`. `undefined` is not sent, as before.
- Lists in parameter types, and the `tags` of `inbox.conversations.updateTags()`, are `readonly`, so a constant list is accepted. `DashboardReportParams.filter` is `object` instead of `Record<string, unknown>`, so a value typed with your own `interface` is accepted.
- `SortOrder<Key>`, the `_order` of a list that sorts by `Key`: `CampaignOrder`, `UserOrder` and the other `*Order` types are `SortOrder` over their list's keys.
- Types of new params and results: `AdvocateAgent`, `AdvocateChanges`, `AdvocateCustomFieldAnswer`, `AdvocateLeaderboardRank`, `AdvocateListAllParams`, `AdvocateRanks`, `AdvocateShareAmountOperator`, `BoardCustomField`, `BoardTopic`, `BulkUpdateAdvocateEntry`, `BulkUpdateAdvocatesParams`, `BulkUpdateAdvocatesResponse`, `CalendarCommentLog`, `CalendarFirstComment`, `CalendarMedia`, `CalendarPostlog`, `CampaignOrder`, `ClickOrder`, `CommentsByPostlogParams`, `ConversationNote`, `ConversationTagOrder`, `ConversationTagPageSize`, `ConversationTimeline`, `ConversationTimelineContent`, `ConversationTimelineEvent`, `CreatedCampaign`, `DashboardDatePeriod`, `DashboardReportWidget`, `DashboardTextWidget`, `ExportOrder`, `LeadActivityListResponse`, `LinkRecord`, `MessageListFilter`, `MessageListItem`, `MessageOrder`, `PostOrder`, `StoryListItem`, `StoryPostlog`, `StoryRepostAuthor`, `StreamType`, `TagOrder`, `UpdateAdvocateParams`, `UpdateMediaParams`, `UserLanguage`, `UserOrder`, `WebhookOrder`, `WorkflowApprovalAction` and `WorkflowDetail`.
- Types that public signatures used without an export: `FirstComment`, `FirstCommentInput`, `CreateNormalStoryParams`, `CreateRepostStoryParams`, `InviteAdvocateBase`, `NewInviteAdvocateParams`, `ReInviteAdvocateParams`, `NewBulkInviteAdvocateEntry` and `ReBulkInviteAdvocateEntry`; and `MessageGetParams`, the params of `publishing.messages.get()`, which were an inline type.
- `WebhookLogEntry` adds `WebhookRequestId` and `Error` (`null` when the delivery had none). The type `WebhookConfigListItem` is exported.
- Comments on the methods, parameters and fields, which editors show, say what a signature cannot: units and time zones, the caps and defaults the API applies, which kind of id a parameter takes, what else a delete or an action changes, and what an empty value in a result means.
- The migration guide, the versioning policy, and README sections on API coverage and on dates and units.

### Fixed

- A counted iterator rejects a page with a missing or invalid `Total`. A nonempty lead activity page must have a usable `Next` cursor. Editing a yielded activity no longer changes how the next page is checked.
- Calendar, approval and dashboard report calls check their required top-level response fields. Custom event lists reject malformed event maps. Creating a workflow note rejects an empty list of created notes.
- `advocacy.topics.update()` returns the name sent even if the caller reuses the argument object before the response arrives.
- A custom `fetch` that fulfills during cancellation or timeout can no longer turn that attempt into a success. Headers received after timeout are ignored, including their status and retry instructions. When a custom response omits headers, `onResponse` receives an empty header object.
- The constructor rejects non-string credentials with `OktopostConfigError`. A non-string request path, upload source or webhook log order, invalid calendar filters and missing objects needed to build a request now raise `OktopostArgumentError` before sending.

#### Security

- The API key, the config that holds it and the `Authorization` value are kept in private fields. In 2.0.0 the client's `httpClient` property, and every namespace's and resource's, led to `config.apiKey` and `authHeader`, so `JSON.stringify`, `util.inspect` or `console.log` of a client, a namespace, a resource or `client.getHttpClient()`, as a logger or an error reporter may do, wrote out the API key. No property reaches them now, and none of these print them. Two more ways for the key to leak are closed under Breaking: the headers `onRequest` gets, and a `baseUrl` with plain `http`.
- Every id a method puts in its path is encoded as one path segment, with `encodeURIComponent`. In 2.0.0 an id containing `/`, `?`, `#` or `%` changed the request: `publishing.posts.delete('../campaign/CAMP1')` sent `DELETE /v2/campaign/CAMP1` and deleted a campaign, `'%2e%2e'` worked like `'..'`, `leads.activities.delete('A1?leadId=EVIL&x=', 'REAL')` made the API read `leadId=EVIL`, and a `#` cut off the rest of the path and the query. Code that passes ids it did not get from the API, such as route parameters, form fields or tool arguments of an AI agent, could be steered to another endpoint, acting with the client's API key. Ids the API issues are letters and digits, which encoding leaves unchanged.
- `verifyWebhookSignature()` and `constructEvents()` throw `OktopostConfigError` when the secret is empty, missing or not a string. 2.0.0 used an empty secret as the HMAC key, so a receiver whose secret setting was empty accepted any delivery that anyone signed with the empty key.
- A body given as bytes is hashed as the bytes received. 2.0.0 decoded it as UTF-8 first, which replaces each invalid byte with U+FFFD, so bodies with different bytes could verify with one signature.

#### Calls and lists

- `account.socialProfiles.update()` sends `POST /credential/:id` with a form body; the PUT body was ignored, so the call reported success and changed nothing.
- `approvals.workflowItemNotes.create()` sends `POST /workflow-item-note/:id` with `note` in the body instead of a PUT with the note on the URL, so a long note no longer makes a long URL.
- `account.teamEntities.delete()` and `advocacy.boardMessages.delete()` (2.0.0: `remove()`) and `advocacy.advocates.delete()` send their parameters on the query string; they failed with 400 because the API ignored the DELETE body. `publishing.calendar.customEvents.delete()`, which worked, sends `id` on the query string as well.
- `inbox.conversationTags.list()` and `listAll()` work: `list()` sends `_count=20` when none is given and `listAll()` pages by 20, the API's maximum. Both failed on every call.
- `approvals.workflowItems.list()` pages: it used to return the first 20 items on every call.
- `leads.activities.listAll()` follows `Next` and returns every activity; it used to stop after the first 100. It throws `OktopostError` if the API starts the list over, instead of looping.
- `account.teams.listAll()` sends one request and yields each team once. The API returns every team in one answer and ignores `_page` and `_count`, so with more than 100 teams 2.0.0 asked again and yielded each team once for every 100 teams.
- `listAll()` stops at the first empty page even when `Total` says there are more, instead of requesting empty pages until the count is reached, and once the items received reach the latest `Total`. 2.0.0 stopped once the page number times the page size reached it. No built-in `listAll()` other than `account.teams.listAll()` lost items that way, because each asks for a page size its endpoint serves. A subclass of `BaseResource` that called `autoPaginate()` with a size the endpoint does not serve, such as `/media`, which serves 12 items for a size outside its list, stopped early and missed the rest.
- `media.folders.list()` with `orderDir: 'desc'` lists the newest folders first. The API sorts ascending when it is sent `orderDir=desc`, as for `asc`, so the SDK leaves `orderDir` out when it is `desc`, in any case, and sends any other value as given.

#### Results

- `publishing.calendar.customEvents.list()`, `listAll()`, `get()`, `create()` and `update()` return `Description` as `''` and `Campaigns` as `[]` when the event has none, and a campaign's `Url` and `Color` as `''` when it has none. The API leaves empty values out of these answers, so the event lacked fields its type declares.
- `publishing.postLog.get()` returns `Stats.EngagementsNetworkSpecific` as `{}` on networks without such metrics, such as X and Bluesky, where the API sends `[]`.
- `publishing.posts.list()` and `listAll()` return `Playlists` as a list, as `get()` does: they parse the JSON text the list sends, an empty value as `null` and text that is not JSON as no playlists.
- `analytics.dashboards.getReportData()` returns `Entities` as `{}`, in `Extended` too, when the rows refer to no entity, and `approvals.workflowItemNotes.list()` returns `Authors` as `{}` for an item without notes, where the API sends `[]`; `analytics.dashboards.get()` returns `Filters` as `{}` for a dashboard without filters.
- `publishing.links.getByHash()` returns `Params` as `{}` for a link without UTM parameters, and `advocacy.stories.get()`, `create()` and `update()` return `Messages`, `Media` and `Topics` as `{}` for a story that has none, where the API sends `[]`. They return `Postlog` as `null` instead of `[]` for a story that is not a repost.

#### Transport

- The client enforces its own `timeout`. A custom `fetch` that ignored the `AbortSignal`, or never settled, held the call until it settled, or forever. The call now rejects with `OktopostTimeoutError` at `timeout`, before the headers and during the body read alike, and ignores what that `fetch` does later, without an unhandled rejection; it is sent again under the same rules as any timeout. At `timeout` the client aborts the signal and then waits for a zero-delay timer: a `fetch` that honors the signal and rejects before that timer fires gives the same `OktopostTimeoutError` as before, with its own error as `cause`; one that rejects later now gives it when the timer fires, with the abort reason as `cause` instead of its own error.
- A client built without the `fetch` option calls `globalThis.fetch` as it is at the time of each request. 2.0.0 kept the one in place when the client was built, so a fetch mock installed later (`vi.stubGlobal`, `jest.spyOn(globalThis, 'fetch')`, MSW) was bypassed and the request went to the network. With neither the option nor a global `fetch`, a request throws `OktopostConfigError` before anything is sent; 2.0.0 threw a `TypeError` when the client was built.
- A call left waiting for the throttle when a test removes its fake timers is never sent, as before, but no longer holds the calls the client makes afterwards, which in 2.0.0 waited forever.
- A `baseUrl` that ends in a slash, such as `https://api.oktopost.com/v2/`, no longer sends requests to paths with `//` (`/v2//me`): trailing slashes are removed. `/v2` is not added, so include it in `baseUrl`.
- `maxRateLimitWaitMs: null` waits up to the 60 s default; 2.0.0 treated it as 0 and threw at once for any `Retry-After` above 0.
- The main entry does not use Node's `Buffer`: the Basic `Authorization` header is built with `btoa` over the UTF-8 bytes of the credentials, so the client also runs where `Buffer` is not defined. The header is the same as before.

#### Errors

- A 401, 403 or 404 no longer loses what the API said: a license refusal (code 30004) can be told from a missing permission, and a missing entity from an unknown route.
- An upload the API refused with a 400 whose body is `{ Result: true, Error }` throws with that `Error` as its message instead of "Request failed with status 400".
- The README and the comments on `OktopostRateLimitError` describe the limits as the API sends them: a 400 for the plan's rate and quota, a 429 for too many calls in 5 seconds, and no `Retry-After` with either. 2.0.0 described 429s that carry `Retry-After`, and an error code, `Errors.API.BurstLimit`, that the API does not have.

#### Webhook deliveries

- `verifyWebhookSignature()` verifies a body passed as a plain `Uint8Array`, such as `new Uint8Array(await request.arrayBuffer())`. 2.0.0 hashed its text form, the bytes as comma-separated numbers (`Uint8Array#toString()`), and returned `false` for every genuine delivery passed that way.
- `import ... from 'oktopost/webhooks'` type-checks under TypeScript's `moduleResolution: node` (`node10`), which does not read `exports`: `package.json` maps the entry with `typesVersions`.
- The webhook example, `examples/webhook-handler-express.ts`, reads the signature from `X-Oktopost-Secret`, the header Oktopost sends, instead of `X-Oktopost-Signature`, which it does not send, so the example rejected every delivery. The example and the README's Webhooks section set a body limit that fits a delivery of 100 payloads, which Express's default of 100 KB answered with 413. The README now shows a handler that reads the raw body and that header, lists the headers of a delivery, says what the signature does not cover (the other headers, and when the delivery was sent), and how to rotate a secret.

### Fixed (type change)

- A permission in `BoardConfig.Roles[].Matrix` can be `null` as well as `true` or `false`.

Types that did not match what the API sends. This section lists what was added or made more precise; the fields that were removed, renamed, retyped or may now be empty are under Breaking, Fields of results.

- `User`: adds `Gender`, `PictureUrl`, which may be `null`, `PrimaryAccountId`, `Language`, and `Teams` from `get()` when the user belongs to a team.
- `UserListItem`: `Role` is the id of a built-in role, `owner` included, or the name of a custom role; adds `Language`.
- `CreateUserParams`: `password` and `timezone` are optional, and the API sets a random password without one; `role` also takes the id of a custom role (`020…`).
- `SocialProfile`: `Status` may be `deleted`; adds `NetworkAccountId`, which `list()` does not send, and `Teams` from `get()`, `update()` and `delete()`.
- `TargetingPreset`: a list is `null` when the preset does not target by it; adds `Gender`, `MinAge`, `MaxAge`, `Education` and `Interests`.
- `Cname`: adds `IsSecure`, `NextGenerateDate`, `CertificateState` and `CertificateId`, which `list()` does not send.
- `NotificationSettings` and `UpdateNotificationParams`: add the notifications the API has, such as `EmailPostFailed`, the approval and expiration emails and `EmailOnAssignmentUpdated`; the Inbox ones come only on an account with Inbox.
- `AdvocateCustomField`: adds `IsRequired`; `Option` is the advocate's answer.
- `AdvocateListItem`: `LastSeen`, `Shares`, `RoleId`, `Role` and `Leaderboards` come with or without `boardId`; with it, adds `BoardJoinDate`, `AgentId` and `AdvocateBoardAgentPostMode`. `Leaderboards` items are typed.
- `Advocate`: adds `Timezone`, and from `get()` with `boardId` and from `update()` `Leaderboard` (`AdvocateLeaderboardRank[]` with leaderboards on for the board, `AdvocateRanks` otherwise), `Agent` (`AdvocateAgent` or `null`) and `CustomFields` (`AdvocateCustomFieldAnswer`), one per custom field of the board.
- `BoardConfig`: has every field the API sends, such as `Roles`, `Channels` and `AnalyticsNotifications`; `NotificationsTimeUTC` is the hour as a number and `SignUpDomains` the domains that may sign up, separated by commas.
- `Board`: adds `HasPendingMessages`, `HasTopics`, `CustomFields` (`BoardCustomField`) when the board has custom fields, and `Teams` from `get()`.
- `Story`: adds `Postlog` (`StoryPostlog`), the LinkedIn post that a repost shares; `ModifiedBy` is `null` until the story is edited.
- `StoryListItem`: has the fields that only the list sends: `PreviewStatus`, such as `scheduled` or `published`; `ResharePostAuthor` (`StoryRepostAuthor`), the LinkedIn profile a repost comes from; and with `boardId` `SharedBy`, the last advocates who shared the story.
- `StoryMessage`: adds `AltTexts` and `PreviewFrame`.
- `Topic`: adds `CustomFields`.
- `ExportDestination`: adds `Key`, `Secret`, `Region`, `Description` and `IncomingWebhookURL`; `Email` is a list of addresses, or one address on an older export.
- `ExportDetail`: `Status` may be `hidden`; `LastRunDate` and `LastRunFile` come once the export has made a file.
- `DashboardListItem`: `Description`, `CreatedBy` and `CreatorName` may be `null`; adds `UserId`; `LinkSharingVisibility` is `none`, `anyone` or `anyone_with_password`, and comes only on an account with link sharing.
- `Dashboard`: adds `Created`, `Modified`, `CreatedBy`, `ModifiedBy`, `DatePeriod` (`DashboardDatePeriod`), `Filters` and `IsFavorite`; no `Type` or `Teams`.
- `DashboardWidget`: a `DashboardReportWidget` (`Type: 'report'`, with its groups, metrics, order, filter, limit and period) or a `DashboardTextWidget` (`Type: 'text'`, with `Content`), both with their authors, dates and `Metadata`; no position or size, which the API does not send.
- `DashboardReportData`: `Data` is the rows, or one KPI row; `Entities` is not sent for a KPI widget, and is `{}` when the rows refer to no entity; adds `Extended`.
- `Conversation`: has every field of the item the API sends, such as `InboxId`, `Source`, `CredentialId`, `Assignment`, `Data` and `LastNote`; `Status` may be `deleted` or `placeholder` from `get()`; `AssigneeId` is `null` when unassigned; `Tags` is always sent; no `ProfileName`.
- `ConversationTagRef`: `{ Id, Created, Modified, InboxId, Value }`.
- `ConversationAssignment`: `{ Ids, AssigneeId }`, the conversations assigned.
- `ConversationTag`: adds `Created`, `Modified`, and `InboxId` from `get()`.
- `CannedResponse`: adds `AccountID`, `Modified`, `EditDate`, `Deleted` and `ModifiedBy`, which is `null` until the response is edited.
- `Lead`: adds `IsOptOut`, `Company`, `Location`, `Website` and `Status`; `RemoteLeads` comes only when the lead is linked to an integration record.
- `WorkflowItemAuthor`: adds `LastLogin`.
- `WorkflowItem`: adds `ApprovedBy`, `RejectedBy` and `History` (`WorkflowApprovalAction`), which `list()` sends.
- `Folder`: adds `FilesCount` from `get()` and `list()`, and `AccountId`, `Status`, `Modified` and `ModifiedBy` from `create()` and `rename()`.
- `Campaign`: adds `IsAutoGenerated`, and `Teams` from `get()`; `LastCommentFound` is `null` until a comment is found; `Status` is `deleted` for a deleted campaign, also in `CampaignListItem`, as `posts.list()` sends it with `withCampaigns`; `campaigns.list()` leaves deleted campaigns out.
- `CampaignListItem`: adds `Color`, `EndDate`, `IsAutoGenerated`, and `PendingAppPosts` and `PendingBoardPosts`, which come on every item of a page where some campaign has pending posts.
- `CampaignListParams.status` takes several statuses separated by commas, without spaces, such as `archived,paused`.
- `Message` and `MessageListItem`: add `IsAppMessage`, `Type`, `VideoTitle`, `VideoPreview`, `PreviewFrame` and `VideoSubtitle` (each may be `null`), `AltTexts`, `LatestScheduleDate`, `AverageEngagement`, `Shares`, `Language`, `IsFeatured` and `FeaturedAt`; `Message` also adds `IsNative`. `AltTexts` is a `string[]`: `get()`, `create()` and `update()` receive one, and `list()` and `listAll()` parse the JSON text the list sends, reading an empty value or text that is not a JSON list as no alt texts, as the API does for `get()`. `IsAppMessage` is a boolean on a message `create()` has just made, and `IsFeatured` is `false` there and on the new message that an `update()` of a sent one resolves to; both are `0` or `1` otherwise. `MessageMedia` is a `MediaItem` without `VideoPreview`.
- `FirstComment`: `ScheduledAt` is the post's start time as a date string; adds `LinkTitle`, `LinkUrl` and `ImageUrl`.
- `Post`: adds `BoardId`, `Postlogs` (see Added), `MessageIds`, which `list()` does not send, and `ApproveStatus`, `Playlists`, `SourceApplication`, `StoryId`, `ShareToInstagramFeed` and `ShareAsInstagramStory`, which are optional.
- `PostlogStats`: the metrics the API sends: `ImpressionsAdded`, `PlaysAdded`, `Reach`, `Engagement`, `Conversions`, the likes, shares and comments in `EngagementsCommon`, the metrics of one network in `EngagementsNetworkSpecific`, and the video, LinkedIn and poll metrics where they apply.
- `Postlog`: `Status` is `success`, `error` or `deleted`.
- `PostStatus` adds `running` and `deleted`; `PostSource` adds `Native`; `MediaType` adds `Audio`.
- `MediaItem` and `MediaListItem`, now one type: add `PreviewFrame`, `VideoSubtitle`, `IsVisible`, `StorageId`, `Width`, `Height`, `Duration`, `Title`, `AltText`, `Source` and `FileChecksum`, and `MimeType`, `VideoId` and `VideoPreview`, which the API sends for one media item too.
- `CustomCalendarEventCampaign`: adds `Url`, `Color` and `Status`.
- `CalendarResponse`: adds `Postlogs` (`CalendarPostlog`), `FirstComments` (`CalendarFirstComment`, keyed by comment id) and `CommentLogs` (`CalendarCommentLog`). `CalendarPost` adds `StartDateTimeUTC` (its `StartDateTime` is in the time zone of the API user), `MessageIds`, `FirstCommentId`, `WorkflowId` and `ShareAsInstagramStory`, and `CalendarMessage` adds `CreatedBy`, `AltTexts`, `VideoPreview` and `PollData`.
- `Tag`: adds `Modified` and `AccountId`, which `list()` does not send.
- `LinkListItem`: a `LinkRecord`, `CommentId` and `CommentLogId` included, with the `CredentialId` of one of the post's profiles, `null` when it has none; a link whose post went to several profiles has one row per profile.

## 2.0.0

### Breaking

- Node.js 24.22.3 or later is required (`engines`), the latest Node.js 24 security release; Node.js 20 and 22 are no longer supported or tested.
- SDK 1.x waited 15 minutes per 429 retry. In 2.0.0, retries use `Retry-After` up to `maxRateLimitWaitMs` (60 s by default). A missing or longer delay raises `OktopostRateLimitError` after the body read or its timeout.
- `OktopostRateLimitError` extends `OktopostApiError` (it still extends `OktopostError`) and carries the response's `Errors`. Code that checks `instanceof OktopostApiError` before `instanceof OktopostRateLimitError` now sends rate limits down the first branch: check `OktopostRateLimitError` first.
- A 429's message comes from the body: the code's text, the first field error, or the plain-text body (up to 200 characters), instead of "Rate limit exceeded".
- `OktopostApiError.errors`, the `data` of `OktopostApiError.fromResponse` and `BaseApiResponse.Errors` are typed `OktopostApiErrors` (`Record<string, Record<string, string>>`) instead of `Record<string, { Error: string }>`. Assigning it to the old type fails, and with `noUncheckedIndexedAccess` `errors.API.Error` is `string | undefined`.
- `OktopostApiError` without `Errors.API.Error` takes its message from the first field error instead of "Unknown API error"; a non-429 answer with `Result: false` carrying `Errors.API.RateLimit` is an `OktopostApiError` with that code's text as its message.
- The response body is read with `text()` instead of `json()`. A custom `fetch` must return a `Response`, or an object with its `status`, `ok`, `headers` (`get()`, `entries()`) and `text()`, and honor the supplied `AbortSignal` while reading the body. A fetch that rejects after that signal fired, with any error, throws `OktopostTimeoutError` with that error as `cause`.
- An `AbortError` that a custom `fetch` throws on its own is passed on as it is. 1.x turned a `DOMException` named `AbortError` into an `OktopostTimeoutError`; only the client's own `timeout` gives that error now. (Added to this list with 3.0.0: the change was missing from it. The [migration guide](https://github.com/Oktopost/oktopost-typescript-sdk/blob/main/docs/migrating-to-3.md#coming-from-1x) shows what it means for tests, along with the `text()` a faked response needs.)
- `timeout` also bounds reading the response body. A body read timeout throws `OktopostTimeoutError` with the response's `statusCode`. After a 2xx or 3xx it is retried only for a GET, after a 4xx never, and after a 5xx like any 5xx. A 429 still follows the rate-limit retry rules using the `Retry-After` header even if its body times out.
- An answer below 500, other than a 429, is not sent again: a 2xx or 3xx that carries `Result: false` or whose body cannot be parsed throws at once, and so does one whose body cannot be read, except for a GET. 1.x retried them with backoff, so a POST could run twice.
- A request that got no answer, a timeout before the headers or a network error, is sent again only for a GET, or when the connection was never opened (`ECONNREFUSED`, `ENOTFOUND`, `EAI_AGAIN`, `UND_ERR_CONNECT_TIMEOUT` on the error or its `cause`). 1.x retried any method, so a POST the server was still running could run twice.
- A body that fails to read for another reason throws `OktopostResponseBodyError` "Failed to read the response body …" with the status and the read error as `cause`, instead of the JSON parse error; it is retried like a body read timeout.
- An error thrown by the `onRequest` or `onResponse` hook is wrapped in `OktopostHookError` (`hook` names the hook, `cause` holds its error, `statusCode` the response's status for `onResponse`) and is never retried. 1.x retried an `onRequest` error with backoff and resent the request after an `onResponse` error.
- A response body that is a JSON `null`, boolean, string or number throws `OktopostError` "Failed to parse JSON response …" with up to 200 characters of the body. A JSON `null` used to throw a `TypeError`, and a JSON boolean, string or number was returned as the result.
- The client throttle lets requests through, parallel ones included, in the order they ask, checking the times they were actually let through: one every 20 ms (at most 50 per second, below 85% of 60) and at most 102 in 6 s (85% of 120 per 5 seconds, plus 1 s because the API counts calls in whole seconds as they arrive). Removing the 51-per-minute cap lets bulk jobs average about 17 requests per second and makes them more likely to reach a server limit.

### Added

- `OktopostRateLimitError.limit` (`OktopostRateLimitKind`), from the code in the response: `'plan'` for the user's API plan (`Errors.API.RateLimit`): its quota for the period, or its calls per second with `retryAfter` 1, `'burst'` for too many calls in a short time (`Errors.API.BurstLimit`, or a 429 without a known code, such as a plain-text `Too Many Requests`).
  - Note, added with 3.0.0: the API has no `Errors.API.BurstLimit` code and sends no `Retry-After` with its limits. It answers the plan limit with a 400, which 2.0.0 throws as an `OktopostApiError`, and too many calls in 5 seconds with a plain-text 429, for which `limit` is `'burst'` and `retryAfter` is undefined.
- `OktopostRateLimitError.retryAfter`: seconds from an integer `Retry-After` header within JavaScript's safe integer range.
- `maxRateLimitWaitMs` client option (default 60 s): the longest `Retry-After` the SDK waits before a retry.
- Exported errors `OktopostResponseBodyError` and `OktopostHookError`, and types `OktopostApiErrors`, `OktopostRateLimitKind`, `OktopostRateLimitErrorOptions`, `OktopostHook`; `OktopostTimeoutError` takes an optional `statusCode` and `{ cause }`, `OktopostError` an optional `{ cause }`.

### Fixed

- `SDK_VERSION`, sent in the `User-Agent`, is the published version: it is read from `package.json`, which the Release workflow sets from the tag before `npm publish` builds the package.
- The body of a 401, 403 or 404 is cancelled, and that of a 429 read, before the error is thrown; undici kept the connection until the unread body was garbage-collected.

## 1.0.8

> Until 3.0.0 this section was headed 1.1.0, the number `package.json` holds between releases. No 1.1.0 was published: these changes are in 1.0.8, of 30 August 2026. Two of them are breaking in a patch version: see Changed.

Brings the SDK to parity with Oktopost API v2.18.0.

### Added

- **Inbox**: `client.inbox.conversations` (list, get, updateStatus, getTimeline, assign, addNote, updateTags, reply, createSalesforceCase), `client.inbox.conversationTags` (list, get, update, delete), and `client.inbox.cannedResponses` (list, get, create).
- **Media namespace**: new `client.media` grouping `media`, `uploads`, and a new `folders` resource (list, get, create, rename, delete). `client.publishing.media` and `client.publishing.uploads` remain as deprecated aliases.
- **Analytics**: `client.analytics.dashboards` (list, get, getReportData) for Social BI dashboards.
- **Publishing**: `client.publishing.posts.changeCampaign()` to move a post to another campaign; `client.publishing.calendar.customEvents` sub-resource (list, get, create, update, delete) for custom calendar events; `targetingPresetId` on create/update post; `workflowId` on create post (create-only); nested `firstComment` object (`{ text?, media? }`, or `null` on update to remove) for LinkedIn first comments; `FirstComment` on post responses.
- **Account**: `client.account.socialProfiles.listTargetingPresets()` for LinkedIn audience targeting presets; `q` name-search and pagination/sorting params on `client.account.users.list()`.
- **Advocacy**: `client.advocacy.advocates.bulkInvite()` (up to 100 entries with partial `Errors`); `boardId`, `lastSeen`, `notSeen`, `neverSeen`, and pagination filters on advocate list, plus board-scoped list fields (`Shares`, `LastSeen`, `Role`, `RoleId`, `CustomFields`, `Leaderboards`); `postlogId` on story create for LinkedIn repost stories.
- **Leads**: `all_leads` parameter on lead list; `PostlogId` on lead activities.
- **Media types**: `PDF` added to the media type filter and supported upload MIME types.
- **Webhooks**: new inbox engagement event types (`newInboxItem`, `newCommentOnInboxItem`, `newDirectMessageOnInboxItem`, `inboxItemReplied`, `newNoteOnInboxItem`, `newInboxItemAssignment`, `inboxItemStatusChange`, `inboxItemTagChange`).

### Changed

- `client.advocacy.advocates.invite()` now returns the API's `Users` response shape (while retaining the base `Errors` field for backward compatibility) and supports re-invite via `userId` plus optional `message`/`role`/`customFields`. Invite params are now an exclusive union: a new invite requires `email` + `firstName` + `lastName`, a re-invite requires `userId`, and the two are mutually exclusive (also applied to `bulkInvite` entries).
- **Breaking**: `client.advocacy.stories.create()` and `.update()` now resolve to the created/updated `Story` (the response `Item`) instead of the raw `BaseApiResponse`. `create()` accepts a discriminated union of a normal story vs. a LinkedIn repost (`postlogId` + optional `generateMessages`), and `Story.Title` is now nullable.
- `client.publishing.calendar.customEvents.update()` now sends an explicit empty value for `campaignIds: []` so an event's campaigns can be cleared (previously an empty array was dropped and treated as "unchanged").
- `client.account.socialProfiles.listTargetingPresets()` now accepts any `_count` from 1 to 100 (previously restricted to 25/50/100).
- Array and nested-object request params are now encoded with bracket notation (`ids[]=a`, `users[0][email]=x`, `firstComment[text]=y`) in both query strings and form bodies, matching the API. Calendar `filters` continues to be sent as a JSON string.

## 1.0.7

> The sections from 1.0.7 down to 1.0.1 were written with 3.0.0, from the tags of those versions. Versions 1.0.2 and 1.0.3 were tagged but not published.

### Fixed

- `client.events.webhooks.update()` sends a POST again, which is what the API reads.

## 1.0.6

Use 1.0.7 instead: `client.events.webhooks.update()` sends a PUT in this version, whose parameters the API does not read.

## 1.0.5

### Added

- `isHidden` on `client.events.webhooks.create()` and `update()`, and `IsHidden` on `WebhookConfig`.

## 1.0.4

### Breaking

- `client.integrations` is removed, with `IntegrationsNamespace` and the types `Integration`, `IntegrationListItem`, `IntegrationAssets`, `IntegrationListParams`, `IntegrationGetParams`, `CreateIntegrationParams` and `UpdateIntegrationParams`. 3.0.0 has the integrations API again, as `client.account.integrations`.
- Node.js 20 or later is required (`engines`); it was 18.

### Fixed

- `verifyWebhookSignature()` and `constructEvent()` use HMAC-SHA1, the algorithm Oktopost signs with, instead of HMAC-SHA256, with which no delivery verified.

## 1.0.1

The same code as 1.0.0.

## 1.0.0

Initial release of the Oktopost Node.js SDK.

> The coverage was not full: see 3.0.0. This version also had `client.integrations`, which 1.0.4 removed, and its signature check did not work before 1.0.4.

### Features

- Full coverage of the Oktopost API v2 across 9 namespaces (37 resource classes)
- Namespace-based API design: `client.publishing.campaigns.list()`
- Auto-pagination with AsyncIterator (`listAll()`) and `collectAll()` utility
- Built-in retry with exponential backoff for 429 and 5xx errors
- Proactive rate limiting to prevent 15-minute lockouts
- Webhook signature verification via separate `oktopost/webhooks` entry point
- Full TypeScript support with exported types for all resources
- Zero runtime dependencies (uses Node.js built-in `fetch` and `node:crypto`)
- Dual ESM/CJS package output
- Debug hooks (`onRequest`/`onResponse`) for logging and monitoring
- US and EU region support
