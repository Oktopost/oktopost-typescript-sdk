# Oktopost Node.js SDK

Official Node.js/TypeScript SDK for the [Oktopost API v2](https://developers.oktopost.com).

## Installation

```bash
npm install oktopost
```

## Requirements

- Node.js 24.22.3 or later
- An Oktopost account with API access

Upgrading from 2.x or 1.x? The [migration guide](https://github.com/Oktopost/oktopost-typescript-sdk/blob/main/docs/migrating-to-3.md) says what to change in your code. The [changelog](https://github.com/Oktopost/oktopost-typescript-sdk/blob/main/CHANGELOG.md) lists every change, and [Versioning](https://github.com/Oktopost/oktopost-typescript-sdk/blob/main/docs/versioning.md) says what a minor or patch version may change.

## Quick Start

```typescript
import { Oktopost } from 'oktopost';

const client = new Oktopost({
  accountId: process.env.OKTOPOST_ACCOUNT_ID!,
  apiKey: process.env.OKTOPOST_API_KEY!,
});

const campaigns = await client.publishing.campaigns.list({ status: 'active' });
console.log(campaigns.Items);
```

## Configuration

```typescript
const client = new Oktopost({
  accountId: 'your-account-id',
  apiKey: 'your-api-key',
  region: 'us', // 'us' (default) or 'eu'
  baseUrl: undefined, // Another address for the API, ending with /v2 (default: from region)
  timeout: 30_000, // Timeout of each attempt in ms, body included (default: 30s)
  maxRetries: 3, // Max retry attempts (default: 3)
  maxRateLimitWaitMs: 60_000, // Longest Retry-After wait before a retry (default: 60s)
  retryWritesOnServerError: false, // Retry a POST, PUT or DELETE after a 5xx (default: false)
  shareThrottle: true, // Share the throttle with the account's other clients (default: true)
  fetch: customFetch, // Custom fetch implementation
  onRequest: (info) => {}, // Debug hook: called before each attempt is sent
  onResponse: (info) => {}, // Debug hook: called for every response whose body was read, error statuses included
});
```

The constructor throws `OktopostConfigError` for a missing or invalid option, such as a `timeout` that is not a number from 1 to 2147483647 or a `baseUrl` that is not an absolute https URL. Every request carries the API key, so a `baseUrl` may use plain http only for `localhost`, `127.0.0.1` or `[::1]`. An option that is `undefined` or `null` counts as not set, and `region` is not checked when `baseUrl` is given.

`baseUrl` must include the API's version, as in `https://proxy.example.com/v2`: the client appends paths such as `/me` to it and adds no `/v2` of its own. Trailing slashes are removed.

`onRequest` receives the method, URL, headers, body and attempt number of each attempt. Its headers are every one sent but `Authorization`, which carries the credentials. The body is the one sent, so it holds what the call passed, such as the `password` of `account.users.create()` and `update()`, and a response's body can hold secrets too, such as the `Secret` of a webhook: leave them out of your logs. `onResponse` receives the status, headers, body, duration and attempt number, with its own copy of the parsed body: the call's result, and whether it fails, are settled before the hook runs, so what the hook changes reaches neither. The client calls both hooks synchronously and does not wait for a promise they return, so an `async` hook must handle its own rejection: an unhandled one ends a Node.js process by default. The client keeps the API key in private fields: no property of the client, its namespaces or resources, or `getHttpClient()` holds it, and `JSON.stringify`, `util.inspect` and `console.log` of them do not show it.

A custom `fetch` should honor the supplied `AbortSignal` through the body read, so a request that times out or is aborted is cancelled. Wrappers around the built-in `fetch` should forward the request options, including `signal` and `redirect`: a response that says it was `redirected` throws `OktopostConfigError`. A `fetch` that ignores the signal is abandoned all the same, at the attempt's timeout (the client's `timeout`, or the call's own) or when the call's `signal` aborts: the call rejects with `OktopostTimeoutError` or `OktopostAbortError` and ignores what that `fetch` does later.

Request parameters are sent in the API's bracket notation (`ids[]=a`, `users[0][email]=b`). Strings, finite numbers, bigints, booleans (`true` as `1`, `false` as `0`), and arrays and plain objects of those are sent; `null` and `undefined` are left out. Any other value, such as a `Date`, a `Map` or a class instance, `NaN` or a symbol, throws `OktopostArgumentError` naming the parameter before anything is sent: pass a date as the string or Unix time the parameter's type names. The parameters object itself must be a plain object too.

## API Namespaces

The SDK mirrors the Oktopost API documentation structure:

| Namespace      | Access              | Resources                                                                                       |
| -------------- | ------------------- | ----------------------------------------------------------------------------------------------- |
| **Account**    | `client.account`    | users, teams, teamEntities, socialProfiles, cnames, conversionTags, integrations, notifications |
| **Publishing** | `client.publishing` | campaigns, messages, posts, postLog, calendar (+ `calendar.customEvents`), tags, links          |
| **Media**      | `client.media`      | media, uploads, folders                                                                         |
| **Analytics**  | `client.analytics`  | postAnalytics, followers, clicks, exports, dashboards                                           |
| **Inbox**      | `client.inbox`      | comments, conversations, conversationTags, cannedResponses                                      |
| **Advocacy**   | `client.advocacy`   | advocates, boards, stories, boardMessages, topics                                               |
| **Approvals**  | `client.approvals`  | workflows, workflowSteps, workflowItems, workflowItemNotes                                      |
| **Streams**    | `client.streams`    | tabs, streams                                                                                   |
| **Leads**      | `client.leads`      | leads, activities, links                                                                        |
| **Events**     | `client.events`     | webhooks, webhookLog, webhookEvents                                                             |

## API Coverage

The SDK covers the [Oktopost REST API](https://developers.oktopost.com/docs/rest) as documented up to version 2.23.1 (November 2026), with the CRM integrations and webhooks APIs. To see whether something newer is covered, look it up in the [API changelog](https://developers.oktopost.com/docs/rest/changelog): this release has what the entries up to 2.23.1 describe, apart from the list below, and nothing from later ones. The version of the SDK does not follow the version of the API. Not covered:

- **Partner and browser APIs, left out on purpose.** Social Authorization (`/v2/social-authorization`) and SSO login tokens (`/v2/auth-token`) are for Oktopost's partners; call them through `client.getHttpClient()` (see [Endpoints the SDK does not cover](#endpoints-the-sdk-does-not-cover)). The reseller accounts API (`reseller.oktopost.com`), SCIM provisioning (`/scim/v2`) and the conversion pixel (`okt.to`) run on other hosts.
- **`postlogId` on `inbox.comments.list()`, left out on purpose.** The API ignores it; use `inbox.comments.listByPostlog()`.
- **Most endpoints and parameters the API docs do not describe, left out on purpose.** The API may change them without notice. The few that are covered say so in their comment.

## Endpoints the SDK Does Not Cover

`client.getHttpClient()` is the supported way to call an endpoint the SDK has no method for. It returns the client's `BaseHttpClient`, whose requests use the client's credentials, throttle, retries, timeout and hooks, take the same `CallOptions`, throw the same errors and resolve to the parsed JSON body as the API sent it, `Result` included:

```typescript
import type { BaseHttpClient } from 'oktopost';

const http: BaseHttpClient = client.getHttpClient();

// GET, PUT and DELETE send their parameters on the query string; the call's options come third
const page = await http.get<{ Result: boolean; Items: unknown[]; Total: number }>(
  '/some-list',
  { _page: 0, _count: 50 },
  { timeout: 5_000 },
);
// POST sends them form-encoded, in the API's bracket notation
await http.post('/some-action', { ids: ['001', '002'] });
// Any method with query and body; the API reads a body only on a POST and on /calendar/custom-events
await http.request('PUT', '/calendar/custom-events', {
  body: { id: '0ce000000000001', title: 'Launch' },
});
```

A path starts with `/` and is appended to `baseUrl`. `BaseHttpClient` is a type export: a client builds the one it uses.

## Results

A method resolves to what the call is about, without the API's `Result` flag: when the call fails, it throws (see Error Handling).

- `get()`, `create()` and `update()` resolve to the item, unless the API answers with success alone: `account.teamEntities.create()`, `advocacy.boardMessages.create()` and `inbox.conversationTags.update()` resolve to `undefined` (see below). `advocacy.topics.create()` resolves to `BoardTopic | null`: `null` when the API user's role may not create topics.
- `list()` resolves to a `Page<T>`: the page's `Items` and the `Total` of the whole list, with the fields some lists add, such as `TotalUnfiltered` on `analytics.dashboards.list()`. A list the API sends whole, without a total, such as `approvals.workflows.list()`, resolves to an array; `leads.activities.list()` pages by `Next` instead of a total.
- A delete or an action that the API answers with nothing but success, such as `publishing.campaigns.delete()`, resolves to `undefined`. An action that answers with data resolves to that data: `advocacy.advocates.invite()` to the invited `Users`, and `account.socialProfiles.delete()` to the profile as the API left it.

```typescript
import type { CampaignListItem, Page } from 'oktopost';

const page: Page<CampaignListItem> = await client.publishing.campaigns.list({ _count: 25 });
console.log(`${page.Items.length} of ${page.Total} campaigns`);

await client.publishing.tags.delete('0AF000000000001');
```

## Dates and Units

The values are the API's own; the SDK does not convert them.

- **Dates in results** are strings, `YYYY-MM-DD HH:MM:SS` in UTC, without a zone, unless the type or its comment says otherwise. JavaScript reads such a string as local time, so name the zone when you parse it, as below. `0000-00-00 00:00:00` means "never".
- **Calendar results are in the time zone of the API user.** `StartDateTime` of a post from `publishing.calendar.get()` is local to that user, with the same moment in UTC in `StartDateTimeUTC`. The days of a custom calendar event are local to the user too. The range you ask for, `fromDate` and `toDate`, is in UTC.
- **Dates in parameters** are Unix time in seconds, not the milliseconds of `Date.now()`, or a string. The type and the comment of each parameter say which: `startDateTime` of a post is Unix seconds, `fromDate` of a calendar query is `YYYY-MM-DD`. A `Date` throws.
- **Text limits** given in bytes count UTF-8: a Hebrew or Cyrillic letter takes 2 bytes, an emoji 4. A text over its limit is a 400.
- **Numbers the API does not have.** In `analytics.followers`, `-1` stands for a day the API has no number for, except on TikTok, where a negative `FollowersAdded` is a loss. In `analytics.postAnalytics`, a metric that the network does not report is `0`, the same as no activity.

```typescript
const post = await client.publishing.posts.get('004000000000001');
const goesOutAt = new Date(`${post.StartDateTime.replace(' ', 'T')}Z`);

const inAnHour = Math.floor(Date.now() / 1000) + 3600;
await client.publishing.posts.update(post.Id, { startDateTime: inAnHour });
console.log(`Moved from ${goesOutAt.toISOString()}`);
```

## Pagination

Three ways to handle paginated endpoints:

```typescript
// 1. Manual pagination
const page = await client.publishing.campaigns.list({ _page: 0, _count: 100 });
console.log(page.Items, page.Total);

// 2. AsyncIterator - streams items one by one
for await (const campaign of client.publishing.campaigns.listAll()) {
  console.log(campaign.Id);
}

// 3. Collect all into an array
const allCampaigns = await Array.fromAsync(client.publishing.campaigns.listAll());
```

TypeScript declares `Array.fromAsync` in the `esnext.array` lib: add it to `lib` in your `tsconfig.json` (`"lib": ["es2022", "esnext.array"]`) if your `lib` does not include it.

## Error Handling

Every error the SDK throws, from `new Oktopost(...)`, its methods and the `oktopost/webhooks` functions, extends `OktopostError`. The two entry points share one `OktopostError` class within a module format, so `instanceof OktopostError` holds for an error from either when both are imported, or both required; the ESM and CommonJS builds each have their own copy of the class. Its `statusCode` is the HTTP status, when a response arrived, and its `requestId` is the `X-Trace-ID` the API gave the request, which Oktopost support can look up.

When a call is answered with an error, a status outside 2xx or `Result: false`, the SDK throws an `OktopostApiError`, or the subclass for the status: `OktopostAuthError` (401), `OktopostPermissionError` (403) or `OktopostNotFoundError` (404); a rate limit throws `OktopostRateLimitError` (a 429, or another answer below 500, redirects aside, whose body carries `Errors.API.RateLimit`). Its `message` is the first message the API sent and `messages` holds them all. `errors` and `codes` are the response's `Errors` and `Codes` as sent, or `undefined` when the API sent them empty. A proxy or load balancer in front of the API can send the error instead, such as a 502 with an HTML page: `messages` is then empty, and `message` is a default text, which can include up to 200 characters of a body that is not JSON. A 2xx whose body is not JSON throws a plain `OktopostError`.

When the body of an answer cannot be read, because the connection breaks or the body stalls, the SDK throws an `OktopostResponseBodyError` or an `OktopostTimeoutError` instead, whose `statusCode` is the status of the answer. A redirect, a 401, 403, 404 or 429 keeps the class of its status.

When no response arrives (a refused or dropped connection, a DNS or TLS failure, or an error thrown by a custom `fetch`), it throws an `OktopostConnectionError` whose `cause` is what `fetch` threw. Its `requestNotSent` is `true` when the connection was never opened, so that send cannot have run; when it is `false`, a POST, PUT or DELETE may have saved its write. It speaks of the last send only: with `retryWritesOnServerError`, an earlier one may have saved the write.

An argument the SDK cannot send, such as an empty id or a `Date`, throws an `OktopostArgumentError` before anything is sent. Its `message` names the argument.

An id the API does not know is a 404 from some methods, such as `publishing.tags.get()`, and a 400 from most, such as `get()` of campaigns, messages, posts and users: do not rely on `OktopostNotFoundError` alone to find a missing entity.

```typescript
import {
  OktopostApiError,
  OktopostAuthError,
  OktopostConnectionError,
  OktopostRateLimitError,
  OktopostNotFoundError,
  OktopostPermissionError,
  OktopostTimeoutError,
} from 'oktopost';

try {
  await client.publishing.tags.get('0AF000000000001');
} catch (err) {
  if (err instanceof OktopostNotFoundError) {
    console.log('Not found:', err.message);
  } else if (err instanceof OktopostAuthError || err instanceof OktopostPermissionError) {
    // The API's reason, such as 'Your license does not include Publishing'
    console.log('Refused:', err.message, err.codes);
  } else if (err instanceof OktopostRateLimitError) {
    // 'plan': over the user's calls per second or quota for the period (a 400);
    // 'burst': too many calls in a few seconds, refused for up to 15 minutes (a 429)
    console.log('Rate limited:', err.limit);
  } else if (err instanceof OktopostApiError) {
    console.log('API error:', err.statusCode, err.message, err.requestId);
  } else if (err instanceof OktopostConnectionError) {
    // code: the system error code, such as ECONNREFUSED or ENOTFOUND
    console.log('No response:', err.code, err.cause);
  } else if (err instanceof OktopostTimeoutError) {
    console.log('Timed out');
  } else {
    throw err;
  }
}
```

## Webhooks

`oktopost/webhooks` checks that a delivery came from Oktopost. It is a separate entry point, so `node:crypto` stays out of the main one.

Oktopost sends a webhook's payloads in a `POST` whose body is a JSON array: one delivery carries up to 100 payloads, the oldest waiting, each up to 64 KB of JSON, so a body can reach about 6.5 MB. `constructEvents` checks the signature and returns that array. Give it the body as the bytes that arrived: the signature covers those bytes, and a body that was parsed and serialised again no longer matches. In Express, mount `express.raw()` on the route, ahead of any `express.json()`, with a body limit above that size. A lower limit, such as Express's default of 100 KB, answers 413 to a large delivery, and Oktopost retries it and then drops its payloads (see Replays below):

```typescript
import express from 'express';
import { constructEvents, OktopostWebhookSignatureError } from 'oktopost/webhooks';

const app = express();

const oktopostBody = express.raw({ type: 'application/json', limit: '7mb' });

app.post('/webhooks/oktopost', oktopostBody, (req, res) => {
  let payloads: Record<string, unknown>[];
  try {
    payloads = constructEvents(req.body, req.headers['x-oktopost-secret'], secret);
  } catch (err) {
    if (err instanceof OktopostWebhookSignatureError) {
      res.sendStatus(401);
      return;
    }
    throw err;
  }

  // Handle each payload once (see Replays below). Payloads can contain personal data.
  console.log('Verified webhook delivery', payloads.length);
  res.sendStatus(200);
});
```

`constructEvents` throws `OktopostWebhookSignatureError` when the signature header is missing, is not 40 lowercase hex digits (a header sent twice, which Node.js joins into one string, is not) or does not match the body, and when it is an array, as `req.headersDistinct` gives every header. It throws `OktopostConfigError` when `secret` is empty or not a string, and `OktopostError` when a verified body is not a JSON array: with the parse error as `cause` when the body is not JSON at all. `verifyWebhookSignature` makes the same check and returns `true` or `false` instead, for a handler that parses the body itself; it throws only for the secret. Both take the header as Node.js gives it (`req.headers['x-oktopost-secret']`) or as `Headers.get()` does, `null` included:

```typescript
import { verifyWebhookSignature } from 'oktopost/webhooks';

const valid = verifyWebhookSignature(rawBody, signature, secret);

// In a handler that receives a Fetch API Request:
async function isFromOktopost(request: Request): Promise<boolean> {
  const body = new Uint8Array(await request.arrayBuffer());
  return verifyWebhookSignature(body, request.headers.get('x-oktopost-secret'), secret);
}
```

Both take the body as a `string`, hashed as UTF-8, or as a `Uint8Array` (a `Buffer` is one), hashed as given.

**Headers.** Oktopost sends these with each delivery:

| Header               | Value                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| `X-Oktopost-Secret`  | The signature: the HMAC-SHA1 of the body, keyed with the webhook's `Secret`, as 40 lowercase hex digits. |
| `X-Oktopost-Webhook` | The webhook's id.                                                                                        |
| `X-Oktopost-Payload` | The ids of the payloads, comma-separated, in the order of the body's array.                              |
| `Content-Type`       | `application/json`                                                                                       |
| `User-Agent`         | `Oktopost UA`                                                                                            |

The signature covers only the body. The other headers are not signed: `X-Oktopost-Webhook` can pick the secret to check with, since a wrong id only makes the check fail, but read nothing else from them that the body does not confirm. A delivery does not name its event; each webhook has one event, so give each webhook its own URL or tell them apart by `X-Oktopost-Webhook`.

**Replays.** The signature has no timestamp, so a delivery that someone captured verifies again when they send it again. Oktopost itself sends a payload again when a delivery fails: no 2xx answer within a few seconds (it follows no redirect). The payload goes out again with the webhook's next delivery, or within about 10 minutes, possibly in one body with newer payloads, and after several failed retries Oktopost drops it. Make the handling idempotent: key it on values inside each payload, such as its ids, which the signature covers, rather than on `X-Oktopost-Payload`, which it does not. For an event that can fire more than once for the same object, the object's id alone is not enough of a key.

**Rotating the secret.** The API has no call that renews a secret; `client.events.webhooks.get(id)` returns the current one.

- In the Oktopost app, Renew in a webhook's settings replaces the secret at once. Every delivery from then on is signed with the new one, payloads that are waiting for a retry included, so deliveries fail until your receiver has it: update the receiver right away, before Oktopost drops the waiting payloads. The app does not list webhooks created with `isHidden: 1`.
- To rotate without failed deliveries, or for a hidden webhook, replace the webhook with one at another URL, such as yours with a different query string. Oktopost refuses a second webhook with the same event and URL (`Webhook.Exists`). After creating one again for the event and URL of a deleted webhook, take its id from `list({ url, event })`.
  1. `create()` the new webhook with `isEnabled: 0` and give its `Secret` to your receiver, which keeps the old one too and picks the secret by `X-Oktopost-Webhook`.
  2. `update()` the new webhook with `isEnabled: 1`, then `delete()` the old one. While both are enabled, each event is delivered to both, so deduplicate across the two webhooks.
  3. Keep the old secret until the old webhook's waiting payloads are sent: Oktopost still sends them for up to 90 minutes after the delete.

## Retry & Rate Limiting

- **Rate limits**: The API limits calls in two ways, and the SDK throws `OktopostRateLimitError` for both. Its `limit` tells them apart; its `statusCode` is the answer's own.
  - `plan`: the API user is over their calls per second or their quota for the period. The API answers 400 with `Errors.API.RateLimit`, and the same for both, so the error cannot tell which. Calls over the rate work again a second later; a used-up quota starts anew when the period ends, at midnight UTC for a daily one.
  - `burst`: too many calls in 5 seconds, a 429. More than 120 from one API user, or from one IP address, block that user or address for 15 minutes. More than 240 from all the users of an account are refused without a block, until the account's calls of the last 5 seconds are fewer. The API answers the same for both, so the error cannot tell which: when calls are still refused a few seconds after the account's other calls have stopped, it is the block, which further calls do not prolong.
  - The API sends no `Retry-After` with either, so `retryAfter` is `undefined` and the error is thrown at once: choose the wait by `limit`. If something between you and the API, such as a proxy, answers with a `Retry-After` in seconds, `retryAfter` holds it, and the SDK waits and sends the request again, whatever its method, when retries remain and the wait fits `maxRateLimitWaitMs`. The API checks its limits before it runs a call, so a refused write was not saved.
  - A 5xx is never a rate limit, whatever its body says. A 429 is one even when its body cannot be read.
- **5xx responses**: The SDK retries a GET with exponential backoff. It does not send a POST, PUT or DELETE again, since the API can answer 5xx after it saved the write, and a second send can repeat it. Set `retryWritesOnServerError: true` to retry writes as well, when every write the client sends is safe to repeat.
- **Other responses**: A request that got no answer (a timeout before the headers, or an `OktopostConnectionError`) is retried only for a GET, or when the connection was never opened, so a POST the server may still be running is not sent twice. After an answer below 500, other than a rate limit, it sends nothing again, except a GET whose 2xx body could not be read. An error thrown by `onRequest` or `onResponse` is wrapped in `OktopostHookError` and never retried. A custom `fetch` that resolves to something other than a `Response`, or to one whose `text()` gives no string, throws `OktopostConfigError`, and the request, which may have gone out, is not sent again.
- **Redirects**: The client follows none, so that a write is neither turned into a GET nor sent on to another address. A 3xx throws an `OktopostApiError` and is never retried: set `baseUrl` to the address that answers the calls. A custom `fetch` that followed the redirect itself throws `OktopostConfigError`, and the call is not sent again either.
- **Client throttle**: The clients of one account and `baseUrl` in a process share one throttle, whatever API key each uses, so a process that builds a client per call is throttled as one. It lets requests through, parallel ones included, in the order they ask: one every 20 ms (at most 50 per second, below the 60 per second the API documents) and at most 102 in 6 s (85% of 120 per 5 seconds, with 1 s to spare for network delay). The API counts the calls of every process and machine: 120 in 5 seconds for an API user, 120 for an IP address whatever accounts it calls, and 240 for an account. The throttle sees only the calls its own process makes for the account, so leave room for the others. `shareThrottle: false` gives a client a throttle of its own, with the same spacing and rates, for calls that something else already throttles; there is no option to turn the throttle off.
- **Throttle in tests**: The clients of one account share the throttle across the tests of a file as well. With real timers, a call can start up to 20 ms after it is made, behind a call an earlier test made (later once 102 calls fill the 6 s window), so a test should wait for its `fetch` to start on real time rather than for a few turns of the event loop. A call a test leaves unawaited can be sent during a later test, through the `fetch` that test installs: await every call. Under fake timers, the second call on an account waits 20 ms of fake time, whichever client makes it: a test whose code builds a client per call must advance the clock (`advanceTimersByTimeAsync(20)`) between calls, also when the fake timers leave `performance` real. Each fake clock that replaces `performance` or `setTimeout` (`useFakeTimers()` replaces both by default in jest and vitest) starts with an empty throttle: the real clock and earlier tests do not hold its calls, calls still waiting on the real clock go out on real timers, and a call left waiting when a test removes its fake clock is never sent. With `performance` faked and the timers left real, the 20 ms are waited in real time. `shareThrottle: false` on the test's clients removes the waits and the late calls between clients; the calls of one client are still spaced.

## Cancelling a Call and Per-Call Timeouts

Every method takes an optional last argument, `{ signal, timeout }` (`CallOptions`):

```typescript
import { OktopostAbortError } from 'oktopost';

const controller = new AbortController();
const pending = client.publishing.posts.list({ _count: 50 }, { signal: controller.signal });
controller.abort();
try {
  await pending;
} catch (err) {
  if (err instanceof OktopostAbortError) {
    console.log('Cancelled:', err.cause);
  }
}

// Each attempt of this call may take up to 2 minutes, in place of the client's timeout
await client.media.uploads.create(
  { source: 'https://example.com/report.pdf', mimeType: 'application/pdf' },
  { timeout: 120_000 },
);

// A deadline for the whole call, retries and waits included
await client.me({ signal: AbortSignal.timeout(10_000) });
```

- **`signal`** aborts the call wherever it is: waiting for the client throttle, waiting for its response or body, or waiting before a retry or for `Retry-After`. The call rejects with `OktopostAbortError`, whose `cause` is the signal's `reason`, and is not sent again; a signal that has already aborted rejects before anything is sent. A signal that aborts after the request was sent does not undo it: the API may still run it, so a POST, PUT or DELETE may have saved its write. `AbortSignal.timeout(ms)` gives an `OktopostAbortError` whose `cause` is a `TimeoutError`.
- **`timeout`** replaces the client's `timeout` for each attempt of that call, by the same rule: an invalid one throws `OktopostConfigError` before anything is sent.
- A `listAll()` sends every page with these options, and stops at the next page once the signal aborts.
- `client.getHttpClient()`'s `get`, `post`, `put` and `delete` take them third, after the query or body: `get('/me', undefined, { timeout: 5_000 })`. Passed second, they would be sent as parameters. `request(method, path, { query, body, signal, timeout })` takes them with the rest.
- `onRequest` and `onResponse` receive `attempt`, 1 for the first send of a call. An attempt that got no response, or whose body could not be read, does not reach `onResponse`: the error the call throws, or the next attempt's `onRequest`, shows it.

## TypeScript

Every type the SDK's methods take or return is exported from the main package. The namespace and resource classes and `BaseHttpClient` are type exports: name them in your own signatures and reach them through a client.

```typescript
import type { CampaignListItem, CampaignsResource, Network } from 'oktopost';

async function activeCampaigns(campaigns: CampaignsResource): Promise<CampaignListItem[]> {
  return Array.fromAsync(campaigns.listAll({ status: 'active' }));
}
const networks: Network[] = ['LinkedIn', 'Twitter'];
```

A list's `_order` type, such as `CampaignOrder`, is `SortOrder<Key>` over the keys that list sorts by: one key, optionally followed by `,0` (descending, the default) or `,1` (ascending), or up to three joined by `|`.

## ESM and CommonJS

The package ships an ES module build for `import` and a CommonJS build for `require`, so jest and other CommonJS runners load it without setup. Each build has its own copy of the SDK. A process that loads `oktopost` both ways, such as an ES module app whose CommonJS dependency requires it, gets both copies, and:

- an error from one copy fails `instanceof` against the classes of the other: compare `err.name` (such as `'OktopostRateLimitError'`) where both can meet;
- clients from different copies keep separate throttles, so together they can send faster than the throttle allows one account.

Load the SDK one way in a process to avoid both. Two installed versions of `oktopost` in one process, and a copy that `jest.resetModules()` or `vi.resetModules()` loads anew, are separate copies in the same way.

## License

MIT
