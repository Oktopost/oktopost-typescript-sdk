# Oktopost Node.js SDK

Official Node.js/TypeScript SDK for the [Oktopost API v2](https://developers.oktopost.com).

## Installation

```bash
npm install oktopost
```

## Requirements

- Node.js 24.22.3 or later
- An Oktopost account with API access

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
  baseUrl: undefined, // Override base URL for testing, /v2 included; trailing slashes are removed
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

The constructor throws `OktopostConfigError` for a missing or invalid option, such as a `timeout` that is not a number from 1 to 2147483647 or a `baseUrl` that is not an absolute https URL. Every request carries the API key, so a `baseUrl` may use plain http only for `localhost`, `127.0.0.1` or `[::1]`. An option set to `null` counts as not set, and `region` is not checked when `baseUrl` is given.

`onRequest` receives the method, URL, headers, body and attempt number of each attempt. Its headers are every one sent but `Authorization`, which carries the credentials. `onResponse` receives the status, headers, body, duration and attempt number, with its own copy of the parsed body: the call's result, and whether it fails, are settled before the hook runs, so what the hook changes reaches neither. The client keeps the API key in private fields: no property of the client, its namespaces or resources, or `getHttpClient()` holds it, and `JSON.stringify`, `util.inspect` and `console.log` of them do not show it.

A custom `fetch` should honor the supplied `AbortSignal` through the body read, so a request that times out or is aborted is cancelled. Wrappers around the built-in `fetch` should forward the request options, including `signal`. A `fetch` that ignores the signal is abandoned all the same, at the attempt's timeout (the client's `timeout`, or the call's own) or when the call's `signal` aborts: the call rejects with `OktopostTimeoutError` or `OktopostAbortError` and ignores what that `fetch` does later.

Request parameters are sent in the API's bracket notation (`ids[]=a`, `users[0][email]=b`). Strings, finite numbers, bigints, booleans, and arrays and plain objects of those are sent; `null` and `undefined` are left out. Any other value, such as a `Date`, a `Map` or a class instance, `NaN` or a symbol, throws `OktopostError` naming the parameter before anything is sent: pass a date as the string or Unix time the parameter's type names.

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

The SDK covers the [Oktopost REST API](https://developers.oktopost.com/docs/rest) as documented up to version 2.23.1, with the CRM integrations and webhooks APIs. Not covered:

- **Partner and browser APIs, left out on purpose.** Social Authorization (`/v2/social-authorization`) and SSO login tokens (`/v2/auth-token`) need an application Oktopost has authorized; call them through `client.getHttpClient()` (see [Endpoints the SDK does not cover](#endpoints-the-sdk-does-not-cover)). The reseller accounts API (`reseller.oktopost.com`), SCIM provisioning (`/scim/v2`) and the conversion pixel (`okt.to`) run on other hosts.
- **`postlogId` on `inbox.comments.list()`, left out on purpose.** The API ignores it; use `inbox.comments.listByPostlog()`.
- **Undocumented endpoints, left out on purpose.** The API answers routes its docs do not list: internal and partner ones (`/v2/apply`, `/v2/credits`, `/v2/looker`, `/v2/mcp-feedback`, `/v2/ping`, `/v2/post-console`, `/v2/raw-export`, `/v2/zapier`, `/v2/media-validate`, `/v2/social-listening-pipeline`, `/v2/webhook-payload`), single-item reads (`GET /v2/cname/:id`, `GET /v2/stream/:id`, `GET /v2/workflow-item/:entityId`), and older routes: `/v2/campaign/:id/messages` and `/posts`, which lead to the message and post lists, and `/v2/campaign/:id/conversions`, `/v2/boardlogin` and `/v2/boardviews`, which lead to no v2 controller.
- **Undocumented parameters, left out on purpose.** The API reads these too, but its docs do not describe them: `id` on `account.users.list()`; `q` and `status` on `account.conversionTags.list()`; `include-entities`, `page` and `limit` on `account.teams.get()`; `_page` and `_order` on `advocacy.boards.list()`; `idempotencyKey` and `messages` (new messages written with the story) on `advocacy.stories.create()`; `note` on `approvals.workflowItems.delete()`; `status` on `leads.leads.list()`; `_page` on `leads.activities.list()`; `maxFileSize` on `media.media.list()`; `title` and `description` on `media.media.create()` and `update()`; `forceType` on `media.folders.list()`; `id` and `tag` on `publishing.campaigns.list()`; `before`, `after` and `postlogId` on `publishing.links.list()`; `ids` on `publishing.posts.list()`; and `link` in the `firstComment` of `publishing.posts.create()` and `update()`.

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
// Any method with query and body; the API reads a body only on a POST and on PUT /calendar/custom-events
await http.request('PUT', '/calendar/custom-events', {
  body: { id: '0CE000000000001', title: 'Launch' },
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

await client.publishing.tags.delete('00E000000000001');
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

When the API answers with an error, the SDK throws an `OktopostApiError`, or the subclass for the status: `OktopostAuthError` (401), `OktopostPermissionError` (403) or `OktopostNotFoundError` (404); a rate limit throws `OktopostRateLimitError` (a 429, or an answer below 500 whose body carries `Errors.API.RateLimit`). Its `message` is the first message the API sent and `messages` holds them all. `errors` and `codes` are the response's `Errors` and `Codes` as sent, or `undefined` when the API sent them empty. When no response arrives (a refused or dropped connection, a DNS or TLS failure, or an error thrown by a custom `fetch`), it throws an `OktopostConnectionError` whose `cause` is what `fetch` threw.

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
  await client.publishing.campaigns.get('invalid-id');
} catch (err) {
  if (err instanceof OktopostNotFoundError) {
    console.log('Not found:', err.message);
  } else if (err instanceof OktopostAuthError || err instanceof OktopostPermissionError) {
    // The API's reason, such as 'Your license does not include Publishing'
    console.log('Refused:', err.message, err.codes);
  } else if (err instanceof OktopostRateLimitError) {
    // limit: 'plan' (your API plan limit) or 'burst' (too many calls in a short time);
    // retryAfter: seconds to wait, when the API sent Retry-After
    console.log('Rate limited:', err.limit, err.retryAfter);
  } else if (err instanceof OktopostApiError) {
    console.log('API error:', err.statusCode, err.messages, err.requestId);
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

Oktopost sends a webhook's payloads in a `POST` whose body is a JSON array: one delivery carries up to 100 payloads, the oldest waiting, each up to 64 KB of JSON, so a body can reach about 6.5 MB. `constructEvents` checks the signature and returns that array. Give it the body as the bytes that arrived: the signature covers those bytes, and a body that was parsed and serialised again no longer matches, since Oktopost usually writes `/` as `\/` and non-ASCII characters as `\uXXXX`. In Express, mount `express.raw()` on the route, ahead of any `express.json()`, with a body limit above that size. A lower limit, such as Express's default of 100 KB, answers 413 to a large delivery, and Oktopost retries it and then drops its payloads (see Replays below):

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

  for (const payload of payloads) {
    // Handle the payload, unless you already handled it (see Replays below).
    console.log(payload);
  }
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

**Replays.** The signature has no timestamp, so a delivery that someone captured verifies again when they send it again. Oktopost itself sends a payload again when a delivery fails: no 2xx answer within 5 seconds (it follows no redirect). The payload goes out again with the webhook's next delivery, or within about 10 minutes, possibly in one body with newer payloads, and after 5 failed retries Oktopost drops it. Make the handling idempotent: key it on values inside each payload, such as its ids, which the signature covers, rather than on `X-Oktopost-Payload`, which it does not. For an event that can fire more than once for the same object, the object's id alone is not enough of a key.

**Rotating the secret.** The API has no call that renews a secret; `client.events.webhooks.get(id)` returns the current one.

- In the Oktopost app, Renew in a webhook's settings replaces the secret at once. Every delivery from then on is signed with the new one, payloads that are waiting for a retry included, so deliveries fail until your receiver has it: update the receiver right away, before Oktopost drops the waiting payloads. The app does not list webhooks created with `isHidden: 1`.
- To rotate without failed deliveries, or for a hidden webhook, replace the webhook with one at another URL, such as yours with a different query string. Oktopost refuses a second webhook with the same event and URL (`Webhook.Exists`), and creating one with the event and URL of a webhook deleted less than 90 minutes ago does not work either.
  1. `create()` the new webhook with `isEnabled: 0` and give its `Secret` to your receiver, which keeps the old one too and picks the secret by `X-Oktopost-Webhook`.
  2. `update()` the new webhook with `isEnabled: 1`, then `delete()` the old one. While both are enabled, each event is delivered to both, so deduplicate across the two webhooks.
  3. Keep the old secret until the old webhook's waiting payloads are sent: Oktopost still sends them for up to 90 minutes after the delete.

## Retry & Rate Limiting

- **Rate limits**: A 429, and an answer below 500 whose body carries `Errors.API.RateLimit`, throws `OktopostRateLimitError`; a 5xx stays an `OktopostApiError` whatever its body says. A 429 is a rate limit even if reading its body times out; another status is one only when its body arrives and carries `Errors.API.RateLimit`. The SDK sends the request again, whatever its method, when retries remain and the answer sends a `Retry-After` that fits `maxRateLimitWaitMs`; the API checks its limits before it runs the call. Without `Retry-After` the error is thrown at once, with `retryAfter` undefined. The error's `statusCode` is the answer's status, and its `limit` is `plan` for `Errors.API.RateLimit`, the plan's quota or calls per second (with `Retry-After`, `retryAfter` is 1 for the per-second rate and the time until the quota resets otherwise), and `burst` for other 429s.
- **5xx responses**: The SDK retries a GET with exponential backoff. It does not send a POST, PUT or DELETE again, since the API can answer 5xx after it saved the write, and a second send can repeat it. Set `retryWritesOnServerError: true` to retry writes as well, when every write the client sends is safe to repeat.
- **Other responses**: A request that got no answer (a timeout before the headers, or an `OktopostConnectionError`) is retried only for a GET, or when the connection was never opened, so a POST the server may still be running is not sent twice. After an answer below 500, other than a rate limit, it sends nothing again, except a GET whose 2xx or 3xx body could not be read. An error thrown by `onRequest` or `onResponse` is wrapped in `OktopostHookError` and never retried. JSON parse errors include up to 200 characters of the body.
- **Client throttle**: The clients of one account and `baseUrl` in a process share one throttle, whatever API key each uses, so a process that builds a client per call is throttled as one. It lets requests through, parallel ones included, in the order they ask: one every 20 ms (at most 50 per second, below 85% of the API's 60) and at most 102 in 6 s (85% of 120 per 5 seconds, with 1 s to spare for network delay). The API blocks an account for 15 minutes after 120 calls in 5 seconds, counting the calls of every process and machine, and limits each IP address to 120 calls in 5 seconds across accounts: those calls also count. `shareThrottle: false` gives a client a throttle of its own, with the same spacing and rates, for calls that something else already throttles; there is no option to turn the throttle off.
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
- `onRequest` and `onResponse` receive `attempt`, 1 for the first send of a call. An attempt that got no response, or whose body could not be read, reaches no hook: the error the call throws, or the next attempt's `onRequest`, shows it.

## TypeScript

Every type the SDK's methods take or return is exported from the main package. The namespace and resource classes and `BaseHttpClient` are type exports: name them in your own signatures and reach them through a client.

```typescript
import type { CampaignListItem, CampaignsResource, Network } from 'oktopost';

async function activeCampaigns(campaigns: CampaignsResource): Promise<CampaignListItem[]> {
  return Array.fromAsync(campaigns.listAll({ status: 'active' }));
}
const networks: Network[] = ['LinkedIn', 'Twitter'];
```

A list's `_order` type, such as `CampaignOrder`, is `SortOrder<Key>` over the keys that list sorts by: one key, optionally followed by `,0` (descending) or `,1` (ascending), or up to three joined by `|`.

## ESM and CommonJS

The package ships an ES module build for `import` and a CommonJS build for `require`, so jest and other CommonJS runners load it without setup. Each build has its own copy of the SDK. A process that loads `oktopost` both ways, such as an ES module app whose CommonJS dependency requires it, gets both copies, and:

- an error from one copy fails `instanceof` against the classes of the other: compare `err.name` (such as `'OktopostRateLimitError'`) where both can meet;
- clients from different copies keep separate throttles, so together they can send faster than the throttle allows one account.

Load the SDK one way in a process to avoid both. Two installed versions of `oktopost` in one process, and a copy that `jest.resetModules()` or `vi.resetModules()` loads anew, are separate copies in the same way.

## License

MIT
