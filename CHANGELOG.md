# Changelog

## 3.0.0

### Breaking

- `BaseHttpClient.put(path, params)` and `delete(path, params)` (reached through `client.getHttpClient()`) send `params` on the query string instead of a form body. The API never read a PUT or DELETE body (except on `/calendar/custom-events`), so calls that passed parameters this way now take effect. To send a form body with a PUT, call `request('PUT', path, { body })`. For PUT and DELETE, the `onRequest` hook now sees the parameters in `url`, and `body` is `undefined`.
- `BaseHttpClient` (reached through `client.getHttpClient()`) throws `OktopostError` before anything is sent when a `path` does not start with `/`. 2.0.0 appended the path to `baseUrl` as it was: with the default `baseUrl`, `get('me')` requested `/v2me`; after a `baseUrl` ending in `/` it reached the intended path; and after a `baseUrl` that is only an origin without a trailing `/`, such as `https://proxy.example.com`, it went to another host (`https://proxy.example.comme`) with the `Authorization` header. Write the path with its leading `/`, as in `get('/me')`.
- `advocacy.topics.create()` resolves to `BoardTopic | null` instead of `Topic`. It used to resolve `undefined` on every call. It resolves `null` when the API user's role may not create topics; if the board already has a topic with that name, you get the existing one.
- `advocacy.topics.update()` resolves to `BoardTopic` instead of `Topic`. It used to resolve `undefined`. `Name` is the new name; `Modified` still shows the previous change, because the API answers with the topic as it was before the rename.
- `publishing.links.update()` resolves to `LinkRecord` instead of `LinkListItem`. It used to throw `Error: Link update for '…' returned no items` on every call.
- `inbox.conversations.getTimeline()` resolves to `ConversationTimeline` (`{ Content, AuditTrail }`) instead of `ConversationTimelineEntry[]`; the API always sent the object.
- `publishing.calendar.customEvents.list()` returns `Items` as an array, in the API's order. At runtime it used to be an object keyed by event ID, despite the array type.
- When a successful response lacks the key a method reads, the method throws an `OktopostError` that names the request and the key, instead of resolving `undefined`. The same applies to `publishing.postLog.listByPost()` and `uploads.validateVideo()`, which used to resolve `[]` and `{}`, and to every `listAll()`, which ended the list or skipped the page when a page had no `Items` or `Items` that is not a list.
- `streams.streams.create()` sends the profile as `credential`; `credentialId` and `network` are removed (the API takes the network from the profile). `type` is a `StreamType`, `keyword` is required for `keyword` streams, and `user` (an X handle) is required for `feed` streams and not accepted for other types. `CreateStreamParams` is a type alias, so it can no longer be extended with `interface … extends`. The old parameters failed on every call with "Missing value for parameter credential".
- `inbox.conversationTags.list()` takes `_count` typed `ConversationTagPageSize` (1 to 20, default 20) instead of `25 | 50 | 100`, and `_order` typed `ConversationTagOrder`; `ConversationTagListParams` no longer extends `PaginationParams`.
- `inbox.comments.list()` no longer accepts `postlogId` (the API ignored it and returned the whole account's comments); use `inbox.comments.listByPostlog()`. `CommentListParams` is a type alias.
- `approvals.workflowItems.list()` takes `_page` and `_count` instead of `page` and `count`, which the API never read.
- `leads.activities.list()` returns `LeadActivityListResponse` (`Items` and `Next`) instead of `PaginatedApiResponse<LeadActivity>`: the API never sent `Total`. It accepts `_count` (1 to 100) and `next`.
- `POST`, `PUT` and `DELETE` requests are no longer sent again after a 5xx answer, a 5xx whose body read timed out included: the API can answer 5xx after it saved the write, so a second send could repeat it (create a second post, run an integration action twice). `GET` requests are retried as before. Set `retryWritesOnServerError: true` to retry writes after a 5xx when every write the client sends is safe to repeat. A write is still sent again when the connection was never opened, and after any rate-limit answer (`OktopostRateLimitError`, a 429 or the plan limit) whose `Retry-After` fits `maxRateLimitWaitMs`.
- A request that got no response throws `OktopostConnectionError` (extends `OktopostError`) instead of what `fetch` threw, such as Node's `TypeError: fetch failed`. That error is its `cause`, and `code` holds the system error code (`ECONNREFUSED`, `ENOTFOUND`, `UND_ERR_SOCKET`, …) from the error or its `cause`. An error a custom `fetch` throws on its own, an `AbortError` or `TimeoutError` included, is wrapped the same way; only the client's `timeout` gives `OktopostTimeoutError`. Replace checks such as `err instanceof TypeError && err.message === 'fetch failed'` with `err instanceof OktopostConnectionError`, and read `err.code` instead of `err.cause.code`.
- The constructor throws `OktopostConfigError` (extends `OktopostError`) instead of `Error` for a missing `accountId` or `apiKey`, and instead of a `TypeError` when called without a config. It now checks the other options too, with `null` counting as not set, and these inputs, which 2.0.0 accepted, throw:
  - `timeout` that is not a finite number from 1 to 2147483647: `0`, negative numbers, `NaN`, `Infinity` and larger numbers, which Node.js timers fire after 1 ms, so 2.0.0 timed out every request at once; and non-numbers such as `'30000'`, which 2.0.0 coerced. Fractions are accepted.
  - `maxRetries` that is not a whole number, 0 or more: negative numbers (2.0.0 never retried), fractions, `NaN` and `Infinity` (2.0.0 retried without limit), and non-numbers such as `'3'`.
  - `maxRateLimitWaitMs` that is negative, `NaN` or not a number, which 2.0.0 treated as "never wait": use `0` instead. Fractions and `Infinity` are accepted; the wait is still capped at 2147483647 ms.
  - `region` other than `'us'` or `'eu'` when `baseUrl` is not set, such as `'EU'` or `''` (2.0.0 failed every request with a `TypeError` from `new URL`). With `baseUrl` set, `region` is ignored, as before.
  - `baseUrl` that is not an absolute `http` or `https` URL, or that carries a user name, a password, a query or a fragment (2.0.0 failed every request or sent it to the wrong path).
  - `fetch`, `onRequest` or `onResponse` that is not a function (2.0.0 failed at the first request), and `retryWritesOnServerError` that is not a boolean.
- `OktopostAuthError` extends `OktopostApiError` (it extended `OktopostError`), so a 401 is also `instanceof OktopostApiError`: in a chain of `instanceof` checks, test `OktopostAuthError` before `OktopostApiError`. Its default message is "Unauthorized: the API refused the credentials or access to this resource" instead of "Authentication failed: invalid Account ID or API Key", since the API also answers 401 for a user without access to the account, an account not in good standing, and a failed integration login.
- Error messages are the API's own text. A 401, 403 or 404 takes its message, `errors` and `codes` from the response body (for example "Could not find user or account", "Your license does not include Publishing", "Integration not found") instead of a fixed text, which remains the default when the body has no message. The body is read within `timeout` instead of being cancelled, so a body that stalls delays the error until `timeout`. For every error answer, the message is the first message the API sent; 2.0.0 took `Errors.API.Error` first, which is the generic text the API appends after the specific reason ("The page you are looking for was not found" after "Pipeline with ID … not found"). Messages are also read from `Errors` sent as `{ Error: '…' }`, as a list or as a list under a key, and from the top-level `Error` of the upload endpoint, where 2.0.0 said "Unknown API error" or "Request failed with status N". Code that matched on the old fixed texts should check the error class, `codes` or `errors` instead.
- `OktopostApiErrors`, the type of `OktopostApiError.errors` and `BaseApiResponse.Errors`, is `Record<string, string | string[] | Record<string, string>> | string[]` instead of `Record<string, Record<string, string>>`: some endpoints send one message per key, a list, or a list under a key. `err.errors?.API` and `err.errors?.Post?.License` no longer compile: use `err.codes` (always keyed by group, then type), `err.messages`, or narrow with `!Array.isArray(err.errors)` and check that the group is an object before reading it.
- `errors` and `codes` are `undefined` when the API sent them empty (`Errors: []`, as for an unknown route) instead of `[]`.
- `OktopostApiError`'s constructor takes an options object as its third parameter, `new OktopostApiError(message, statusCode, { errors, codes, messages, cause, requestId })`, instead of `errors`: wrap the old argument as `{ errors }`. `OktopostAuthError`, `OktopostPermissionError` and `OktopostNotFoundError` take `(message?, options?)`.
- `OktopostApiError.fromResponse(statusCode, body)` returns the subclass for the status (`OktopostAuthError` for 401, `OktopostPermissionError` for 403, `OktopostNotFoundError` for 404, `OktopostRateLimitError` for 429, and for a status below 500 with a body carrying `Errors.API.RateLimit`) instead of an `OktopostApiError`, and also reads `Result`, `Codes` and `Error` from the body.
- A 429 takes its message from the first message the API sent, then the plain-text body. A JSON 429 body without any message gives "Too Many Requests" instead of the raw JSON text.
- An answer carrying the API's plan rate limit, `Errors.API.RateLimit`, throws `OktopostRateLimitError` with `limit: 'plan'` for any status below 500: for a 429, as before, and now also for any other status below 500, which 2.0.0 threw as the error of the status, such as a plain `OktopostApiError` for a 400. `statusCode` is the status the answer had, and the error still extends `OktopostApiError`. A 5xx stays an `OktopostApiError` whatever its body says. `retryAfter` is set only when the answer sends `Retry-After`. The request is sent again, whatever its method, only when `Retry-After` fits `maxRateLimitWaitMs`, so an answer without the header is thrown at once, as before. Code that detected the plan limit as an `OktopostApiError` whose `errors` carry `API.RateLimit` should check `err instanceof OktopostRateLimitError && err.limit === 'plan'`; in a chain of `instanceof` checks, test `OktopostRateLimitError` before `OktopostApiError`. Code that treats every `OktopostRateLimitError` as a short burst and retries, for example after `(err.retryAfter ?? 1)` seconds, now also receives the plan limit, which may last until the plan's quota resets: check `limit` and `retryAfter` first, and do not assume `statusCode` is 429.
- A request parameter the SDK cannot send throws `OktopostError` before anything is sent, with a message naming it, such as "Cannot send params.startDateTime of POST /post, which is a Date: pass the date string or Unix time the parameter's type names". Strings, finite numbers, bigints, booleans, and arrays and plain objects of those are sent, and `null` and `undefined` left out, as before. Everything else throws, for a nested value and for the parameters object itself: a `Date`, `Map`, `Set`, `URL` or other object that is not a plain object or an array, which 2.0.0 dropped without sending anything for it; a class instance, whose own fields 2.0.0 sent; and a symbol, a function, `NaN` or `Infinity`, which 2.0.0 sent as text. Pass a date as the string or Unix time the parameter's type names, and spread a class instance into a plain object (`{ ...params }`).

### Added

- `BaseHttpClient.request(method, path, { query, body })`, with the exported types `HttpMethod` and `RequestOptions`. A GET with a body throws `OktopostError`.
- `inbox.comments.listByPostlog(postlogId, { beforeDate, beforeCommentId }?)`. The API pages it only for X; both comment methods are marked deprecated, as the API marks `/v2/comments`.
- Types: `BoardTopic`, `LinkRecord`, `ConversationTimeline`, `ConversationTimelineContent`, `ConversationTimelineEvent`, `StreamType`, `ConversationTagPageSize`, `ConversationTagOrder`, `CommentsByPostlogParams`, `LeadActivityListResponse`.
- `requestId` on every error built from a response: the `X-Trace-ID` header the API gave the request, which Oktopost support can look up.
- `OktopostApiError.codes`: the response's `Codes`, the numeric code of each message keyed like `errors`, such as `{ Post: { License: 30004 } }`.
- `OktopostApiError.messages`: every message the response carried, in order, those in `Errors` and the top-level `Error` alike; `message` is `messages[0]` when there is one.
- `retryWritesOnServerError` client option (default `false`).
- Exported errors `OktopostConnectionError` (`code`, `cause`) and `OktopostConfigError`, and types `OktopostApiCodes`, `OktopostErrorOptions` and `OktopostApiErrorOptions`. `OktopostError`, `OktopostTimeoutError`, `OktopostResponseBodyError` and `OktopostHookError` take `requestId` in their options.

### Fixed

- `account.socialProfiles.update()` sends `POST /credential/:id` with a form body; the PUT body was ignored.
- `approvals.workflowItemNotes.create()` sends `POST /workflow-item-note/:id` with `note` in the body instead of a PUT with the note on the URL.
- `account.teamEntities.remove()`, `advocacy.advocates.delete()` and `advocacy.boardMessages.remove()` send their parameters on the query string; they failed with 400 because the API ignored the DELETE body. `publishing.calendar.customEvents.delete()` sends `id` on the query string.
- `inbox.conversationTags.list()` and `listAll()` work: `list()` sends `_count=20` when none is given and `listAll()` pages by 20, the API's maximum. Both failed on every call.
- `approvals.workflowItems.list()` pages: it used to return the first 20 items on every call.
- `leads.activities.listAll()` follows `Next` and returns every activity; it used to stop after the first 100. It throws `OktopostError` if the API returns the same page again instead of looping.
- A 401, 403 or 404 no longer loses what the API said: a license refusal (code 30004) can be told from a missing permission, and a missing entity from an unknown route.
- An upload the API refused with a 400 whose body is `{ Result: true, Error }` throws with that `Error` as its message instead of "Request failed with status 400".
- `maxRateLimitWaitMs: null` waits up to the 60 s default; 2.0.0 treated it as 0 and threw at once for any `Retry-After` above 0.
- A client built without the `fetch` option calls `globalThis.fetch` as it is at the time of each request. 2.0.0 kept the one in place when the client was built, so a fetch mock installed later (`vi.stubGlobal`, `jest.spyOn(globalThis, 'fetch')`, MSW) was bypassed and the request went to the network. With neither the option nor a global `fetch`, a request throws `OktopostConfigError` before anything is sent; 2.0.0 threw a `TypeError` when the client was built.
- `listAll()` stops at the first empty page even when `Total` says there are more, instead of requesting empty pages until the count is reached.
- The client enforces its own `timeout`. A custom `fetch` that ignored the `AbortSignal`, or never settled, held the call until it settled, or forever. The call now rejects with `OktopostTimeoutError` at `timeout`, before the headers and during the body read alike, and ignores what that `fetch` does later, without an unhandled rejection; it is sent again under the same rules as any timeout. At `timeout` the client aborts the signal and then waits for a zero-delay timer: a `fetch` that honors the signal and rejects before that timer fires gives the same `OktopostTimeoutError` as before, with its own error as `cause`; one that rejects later now gives it when the timer fires, with the abort reason as `cause` instead of its own error.
- A `baseUrl` that ends in a slash, such as `https://api.oktopost.com/v2/`, no longer sends requests to paths with `//` (`/v2//me`): trailing slashes are removed. `/v2` is not added, so include it in `baseUrl`.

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
