# Changelog

## 2.0.0

### Breaking

- Node.js 24.22.3 or later is required (`engines`), the latest Node.js 24 security release; Node.js 20 and 22 are no longer supported or tested.
- SDK 1.x waited 15 minutes per 429 retry. In 2.0.0, retries use `Retry-After` up to `maxRateLimitWaitMs` (60 s by default). A missing or longer delay raises `OktopostRateLimitError` after the body read or its timeout.
- `OktopostRateLimitError` extends `OktopostApiError` (it still extends `OktopostError`) and carries the response's `Errors`. Code that checks `instanceof OktopostApiError` before `instanceof OktopostRateLimitError` now sends rate limits down the first branch: check `OktopostRateLimitError` first.
- A 429's message comes from the body: the code's text, the first field error, or the plain-text body (up to 200 characters), instead of "Rate limit exceeded".
- `OktopostApiError.errors`, the `data` of `OktopostApiError.fromResponse` and `BaseApiResponse.Errors` are typed `OktopostApiErrors` (`Record<string, Record<string, string>>`) instead of `Record<string, { Error: string }>`. Assigning it to the old type fails, and with `noUncheckedIndexedAccess` `errors.API.Error` is `string | undefined`.
- `OktopostApiError` without `Errors.API.Error` takes its message from the first field error instead of "Unknown API error"; a non-429 answer with `Result: false` carrying `Errors.API.RateLimit` is an `OktopostApiError` with that code's text as its message.
- The response body is read with `text()` instead of `json()`. A custom `fetch` must return a `Response`, or an object with its `status`, `ok`, `headers` (`get()`, `entries()`) and `text()`, and honor the supplied `AbortSignal` while reading the body. A fetch that rejects after that signal fired, with any error, throws `OktopostTimeoutError` with that error as `cause`.
- `timeout` also bounds reading the response body. A body read timeout throws `OktopostTimeoutError` with the response's `statusCode`. After a 2xx or 3xx it is retried only for a GET, after a 4xx never, and after a 5xx like any 5xx. A 429 still follows the rate-limit retry rules using the `Retry-After` header even if its body times out.
- An answer below 500, other than a 429, is not sent again: a 2xx or 3xx that carries `Result: false` or whose body cannot be parsed throws at once, and so does one whose body cannot be read, except for a GET. 1.x retried them with backoff, so a POST could run twice.
- A request that got no answer, a timeout before the headers or a network error, is sent again only for a GET, or when the connection was never opened (`ECONNREFUSED`, `ENOTFOUND`, `EAI_AGAIN`, `UND_ERR_CONNECT_TIMEOUT` on the error or its `cause`). 1.x retried any method, so a POST the server was still running could run twice.
- A body that fails to read for another reason throws `OktopostResponseBodyError` "Failed to read the response body …" with the status and the read error as `cause`, instead of the JSON parse error; it is retried like a body read timeout.
- An error thrown by the `onRequest` or `onResponse` hook is wrapped in `OktopostHookError` (`hook` names the hook, `cause` holds its error, `statusCode` the response's status for `onResponse`) and is never retried. 1.x retried an `onRequest` error with backoff and resent the request after an `onResponse` error.
- A response body that is a JSON `null`, boolean, string or number throws `OktopostError` "Failed to parse JSON response …" with up to 200 characters of the body. A JSON `null` used to throw a `TypeError`, and a JSON boolean, string or number was returned as the result.
- The client throttle lets requests through, parallel ones included, in the order they ask, checking the times they were actually let through: one every 20 ms (at most 50 per second, below 85% of 60) and at most 102 in 6 s (85% of 120 per 5 seconds, plus 1 s because the API counts calls in whole seconds as they arrive). Removing the 51-per-minute cap lets bulk jobs average about 17 requests per second and makes them more likely to reach a server limit.

### Added

- `OktopostRateLimitError.limit` (`OktopostRateLimitKind`), from the code in the response: `'plan'` for the user's API plan (`Errors.API.RateLimit`): its quota for the period, or its calls per second with `retryAfter` 1, `'burst'` for too many calls in a short time (`Errors.API.BurstLimit`, or a 429 without a known code, such as a plain-text `Too Many Requests`).
- `OktopostRateLimitError.retryAfter`: seconds from an integer `Retry-After` header within JavaScript's safe integer range.
- `maxRateLimitWaitMs` client option (default 60 s): the longest `Retry-After` the SDK waits before a retry.
- Exported errors `OktopostResponseBodyError` and `OktopostHookError`, and types `OktopostApiErrors`, `OktopostRateLimitKind`, `OktopostRateLimitErrorOptions`, `OktopostHook`; `OktopostTimeoutError` takes an optional `statusCode` and `{ cause }`, `OktopostError` an optional `{ cause }`.

### Fixed

- `SDK_VERSION`, sent in the `User-Agent`, is the published version: it is read from `package.json`, which the Release workflow sets from the tag before `npm publish` builds the package.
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
