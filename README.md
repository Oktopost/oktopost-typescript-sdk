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
  fetch: customFetch, // Custom fetch implementation
  onRequest: (info) => {}, // Debug hook: called before each attempt is sent
  onResponse: (info) => {}, // Debug hook: called for every response whose body was read, error statuses included
});
```

The constructor throws `OktopostConfigError` for a missing or invalid option, such as a `timeout` that is not a number from 1 to 2147483647 or a `baseUrl` that is not an absolute http or https URL. An option set to `null` counts as not set, and `region` is not checked when `baseUrl` is given.

A custom `fetch` should honor the supplied `AbortSignal` through the body read, so a request that times out or is aborted is cancelled. Wrappers around the built-in `fetch` should forward the request options, including `signal`. A `fetch` that ignores the signal is abandoned all the same, at the attempt's timeout (the client's `timeout`, or the call's own) or when the call's `signal` aborts: the call rejects with `OktopostTimeoutError` or `OktopostAbortError` and ignores what that `fetch` does later.

Request parameters are sent in the API's bracket notation (`ids[]=a`, `users[0][email]=b`). Strings, finite numbers, bigints, booleans, and arrays and plain objects of those are sent; `null` and `undefined` are left out. Any other value, such as a `Date`, a `Map` or a class instance, `NaN` or a symbol, throws `OktopostError` naming the parameter before anything is sent: pass a date as the string or Unix time the parameter's type names.

## API Namespaces

The SDK mirrors the Oktopost API documentation structure:

| Namespace      | Access              | Resources                                                                              |
| -------------- | ------------------- | -------------------------------------------------------------------------------------- |
| **Account**    | `client.account`    | users, teams, teamEntities, socialProfiles, cnames, conversionTags, notifications      |
| **Publishing** | `client.publishing` | campaigns, messages, posts, postLog, calendar (+ `calendar.customEvents`), tags, links |
| **Media**      | `client.media`      | media, uploads, folders                                                                |
| **Analytics**  | `client.analytics`  | postAnalytics, followers, clicks, exports, dashboards                                  |
| **Inbox**      | `client.inbox`      | comments, conversations, conversationTags, cannedResponses                             |
| **Advocacy**   | `client.advocacy`   | advocates, boards, stories, boardMessages, topics                                      |
| **Approvals**  | `client.approvals`  | workflows, workflowSteps, workflowItems, workflowItemNotes                             |
| **Streams**    | `client.streams`    | tabs, streams                                                                          |
| **Leads**      | `client.leads`      | leads, activities, links                                                               |
| **Events**     | `client.events`     | webhooks, webhookLog                                                                   |

> Note: `client.publishing.media` and `client.publishing.uploads` are deprecated aliases of `client.media.media` and `client.media.uploads`. Prefer the `client.media` namespace.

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
import { collectAll } from 'oktopost';
const allCampaigns = await collectAll(client.publishing.campaigns.listAll());
```

## Error Handling

Every error the client throws, from `new Oktopost(...)` and its methods, extends `OktopostError`. Its `statusCode` is the HTTP status, when a response arrived, and its `requestId` is the `X-Trace-ID` the API gave the request, which Oktopost support can look up.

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

Webhook signature verification uses a separate entry point to keep `node:crypto` out of the main bundle:

```typescript
import { verifyWebhookSignature, constructEvent } from 'oktopost/webhooks';

// Verify signature
const isValid = verifyWebhookSignature(rawBody, signature, secret);

// Or verify + parse in one step
const event = constructEvent(rawBody, signature, secret);
console.log(event.event, event.data);
```

## Retry & Rate Limiting

- **Rate limits**: A 429, and an answer below 500 whose body carries `Errors.API.RateLimit`, throws `OktopostRateLimitError`; a 5xx stays an `OktopostApiError` whatever its body says. A 429 is a rate limit even if reading its body times out; another status is one only when its body arrives and carries `Errors.API.RateLimit`. The SDK sends the request again, whatever its method, when retries remain and the answer sends a `Retry-After` that fits `maxRateLimitWaitMs`; the API checks its limits before it runs the call. Without `Retry-After` the error is thrown at once, with `retryAfter` undefined. The error's `statusCode` is the answer's status, and its `limit` is `plan` for `Errors.API.RateLimit`, the plan's quota or calls per second (with `Retry-After`, `retryAfter` is 1 for the per-second rate and the time until the quota resets otherwise), and `burst` for other 429s.
- **5xx responses**: The SDK retries a GET with exponential backoff. It does not send a POST, PUT or DELETE again, since the API can answer 5xx after it saved the write, and a second send can repeat it. Set `retryWritesOnServerError: true` to retry writes as well, when every write the client sends is safe to repeat.
- **Other responses**: A request that got no answer (a timeout before the headers, or an `OktopostConnectionError`) is retried only for a GET, or when the connection was never opened, so a POST the server may still be running is not sent twice. After an answer below 500, other than a rate limit, it sends nothing again, except a GET whose 2xx or 3xx body could not be read. An error thrown by `onRequest` or `onResponse` is wrapped in `OktopostHookError` and never retried. JSON parse errors include up to 200 characters of the body.
- **Client throttle**: Each SDK client lets its requests through, parallel ones included, in the order they ask: one every 20 ms (at most 50 per second, below 85% of the API's 60) and at most 102 in 6 s (85% of 120 per 5 seconds, with 1 s to spare for network delay). Other clients sharing the same account or IP also count toward the server's limits.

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

All types are exported from the main package:

```typescript
import { Oktopost, type Campaign, type Post, type User, type Network } from 'oktopost';
```

## License

MIT
