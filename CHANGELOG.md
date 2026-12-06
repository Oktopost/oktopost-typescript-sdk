# Changelog

## 2.0.0

Rate limits: honor `Retry-After` and say which limit was hit.

On any 429, 1.x sleeps 15 minutes before each retry (up to 45 minutes with the default `maxRetries`); 2.0.0 waits only for a `Retry-After` that fits `maxRateLimitWaitMs`.

### Breaking

- A rate limit no longer sleeps a flat 15 minutes per retry. A 429 is retried only when its `Retry-After` fits `maxRateLimitWaitMs` (default 60 s); a longer `Retry-After`, or none, throws `OktopostRateLimitError` at once.
- `OktopostRateLimitError` extends `OktopostApiError` (it still extends `OktopostError`) and carries the response's `Errors`. Code that checks `instanceof OktopostApiError` before `instanceof OktopostRateLimitError` now sends rate limits down the first branch: check `OktopostRateLimitError` first.
- A 429's message comes from the body: the code's text, the first field error, or the plain-text body (up to 200 characters), instead of "Rate limit exceeded".
- `OktopostApiError.errors`, and the `data` of `OktopostApiError.fromResponse`, are typed `OktopostApiErrors` (`Record<string, Record<string, string>>`) instead of `Record<string, { Error: string }>`. Assigning it to the old type fails, and with `noUncheckedIndexedAccess` `errors.API.Error` is `string | undefined`.
- `OktopostApiError` without `Errors.API.Error` takes its message from the first field error instead of "Unknown API error"; a non-429 answer with `Result: false` carrying `Errors.API.RateLimit` is an `OktopostApiError` with that code's text as its message.
- The response body is read with `text()` instead of `json()`. A custom `fetch` must return a `Response` (or an object with `text()`).
- `timeout` also bounds reading the response body; it used to stop at the headers, so a body that stalled hung the call. A timeout after the headers arrived throws `OktopostTimeoutError` with the response's `statusCode` and is not retried, since the server already answered.
- A response body that is a JSON `null`, string or number throws `OktopostError` "Failed to parse JSON response …" with up to 200 characters of the body. A JSON `null` used to throw a `TypeError`, and a JSON string or number was returned as the result.
- The built-in throttle follows the documented limits (60 per second, 120 per 5 seconds, at 85%) instead of 51 per minute, and counts a request when it is sent, so parallel requests are counted. A client can now send about 20 requests per second instead of about 1, so a bulk job that never met a rate limit in 1.x can reach one; with a `Retry-After` longer than `maxRateLimitWaitMs` it then throws `OktopostRateLimitError`.

### Added

- `OktopostRateLimitError.limit` (`OktopostRateLimitKind`), from the code in the response: `'plan'` for the per-user API plan limit (`Errors.API.RateLimit`), `'burst'` for too many calls in a short time (`Errors.API.BurstLimit`, or a 429 without a known code, such as a plain-text `Too Many Requests`).
- `OktopostRateLimitError.retryAfter`: seconds from the `Retry-After` header, read as digits only; any other value is ignored.
- `maxRateLimitWaitMs` client option (default 60 s): the longest `Retry-After` the SDK waits before a retry.
- Exported types `OktopostApiErrors`, `OktopostRateLimitKind`, `OktopostRateLimitErrorOptions`; `OktopostTimeoutError` takes an optional `statusCode`.

### Fixed

- The body of a 401, 403 or 404 is cancelled, and that of a 429 read, before the error is thrown; undici kept the connection until the unread body was garbage-collected.

## 1.1.0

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
- Array and nested-object request params are now encoded with PHP-style bracket notation (`ids[]=a`, `users[0][email]=x`, `firstComment[text]=y`) in both query strings and form bodies, matching the API. Calendar `filters` continues to be sent as a JSON string.

## 1.0.0

Initial release of the Oktopost Node.js SDK.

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
