# Oktopost Node.js SDK

Official Node.js/TypeScript SDK for the [Oktopost API v2](https://developers.oktopost.com).

## Installation

```bash
npm install oktopost
```

## Requirements

- Node.js 18 or later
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
  region: 'us',               // 'us' (default) or 'eu'
  baseUrl: undefined,         // Override base URL for testing
  timeout: 30_000,            // Request timeout in ms, body included (default: 30s)
  maxRetries: 3,              // Max retry attempts (default: 3)
  maxRateLimitWaitMs: 60_000, // Longest Retry-After wait before a retry (default: 60s)
  fetch: customFetch,         // Custom fetch implementation
  onRequest: (info) => {},    // Debug hook: called before each request
  onResponse: (info) => {},   // Debug hook: called after each response
});
```

## API Namespaces

The SDK mirrors the Oktopost API documentation structure:

| Namespace | Access | Resources |
|-----------|--------|-----------|
| **Account** | `client.account` | users, teams, teamEntities, socialProfiles, cnames, conversionTags, notifications |
| **Publishing** | `client.publishing` | campaigns, messages, posts, postLog, calendar (+ `calendar.customEvents`), tags, links |
| **Media** | `client.media` | media, uploads, folders |
| **Analytics** | `client.analytics` | postAnalytics, followers, clicks, exports, dashboards |
| **Inbox** | `client.inbox` | comments, conversations, conversationTags, cannedResponses |
| **Advocacy** | `client.advocacy` | advocates, boards, stories, boardMessages, topics |
| **Approvals** | `client.approvals` | workflows, workflowSteps, workflowItems, workflowItemNotes |
| **Streams** | `client.streams` | tabs, streams |
| **Leads** | `client.leads` | leads, activities, links |
| **Events** | `client.events` | webhooks, webhookLog |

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

```typescript
import {
  OktopostApiError,
  OktopostAuthError,
  OktopostRateLimitError,
  OktopostNotFoundError,
  OktopostPermissionError,
  OktopostTimeoutError,
} from 'oktopost';

try {
  await client.publishing.campaigns.get('invalid-id');
} catch (err) {
  if (err instanceof OktopostNotFoundError) {
    console.log('Campaign not found');
  } else if (err instanceof OktopostAuthError) {
    console.log('Invalid credentials');
  } else if (err instanceof OktopostRateLimitError) {
    // limit: 'user' (your API plan limit), 'burst' (a block after too many calls)
    // or 'account' (the account-wide ceiling, no block);
    // retryAfter: seconds to wait, when the API sent Retry-After
    console.log('Rate limited:', err.limit, err.retryAfter);
  } else if (err instanceof OktopostApiError) {
    console.log('API error:', err.message, err.errors);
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

The SDK includes built-in retry logic and proactive rate limiting:

- **Retries**: Automatically retries 5xx (server errors) with exponential backoff
- **Rate-limit errors**: Waits for `Retry-After` and retries, up to `maxRateLimitWaitMs`; a longer wait, or a burst block without `Retry-After` (it can last 15 minutes), throws `OktopostRateLimitError` so you decide. `limit` comes from the code in the response: `user` for the per-user plan limit (`Errors.API.RateLimit`, with any status: 429 or 400), `account` for the account-wide ceiling (`Errors.API.AccountLimit`), `burst` for `Errors.API.BurstLimit` or a 429 without a known code. Without `Retry-After`, `user` and `account` are retried with backoff
- **Errors**: The body of a 401, 403, 404 or 429 is read or cancelled before the error is thrown, so the connection is released; a response that is not JSON throws `OktopostError` with up to 200 characters of its body in the message
- **Never retries**: 400 (other than the plan limit), 401, 403, 404 (client errors)
- **Rate limiting**: Proactively delays requests at 85% of the documented limits (60 per second, 120 per 5 seconds) to reduce the risk of the 15-minute lockout; requests sent in parallel count before they go. The throttle counts only this client's requests: other clients, processes or callers on the same account or IP share the API's limits

## TypeScript

All types are exported from the main package:

```typescript
import { Oktopost, type Campaign, type Post, type User, type Network } from 'oktopost';
```

## License

MIT
