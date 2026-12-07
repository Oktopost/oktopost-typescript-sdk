import { BaseHttpClient, describeValue } from './http/base-client.js';
import { OktopostConfigError } from './http/errors.js';
import { AccountNamespace } from './resources/account/index.js';
import { PublishingNamespace } from './resources/publishing/index.js';
import { AnalyticsNamespace } from './resources/analytics/index.js';
import { InboxNamespace } from './resources/inbox/index.js';
import { MediaNamespace } from './resources/media/index.js';
import { AdvocacyNamespace } from './resources/advocacy/index.js';
import { ApprovalsNamespace } from './resources/approvals/index.js';
import { StreamsNamespace } from './resources/streams/index.js';
import { LeadsNamespace } from './resources/leads/index.js';
import { EventsNamespace } from './resources/events/index.js';
import type { MeResponse, OktopostRequestInfo, OktopostResponseInfo } from './types/common.js';

/**
 * Client options. The constructor throws `OktopostConfigError` for a missing or invalid one,
 * before any request is sent. `null` counts as not set.
 */
export interface OktopostConfig {
  accountId: string;
  apiKey: string;
  region?: 'us' | 'eu';
  /**
   * An absolute http or https URL, without credentials, query or fragment. Overrides `region`,
   * which is then not checked.
   */
  baseUrl?: string;
  /**
   * Milliseconds one attempt may take, reading the response body included: a number from 1 to
   * 2147483647, the longest delay Node.js timers support (a longer one fires after 1 ms). Default
   * 30000. Node's built-in `fetch` gives up on its own after 300 s without headers, which this
   * client reports as `OktopostConnectionError`, or 300 s without body data, reported as
   * `OktopostResponseBodyError`; a longer `timeout` does not extend those.
   */
  timeout?: number;
  /** How many times a request may be sent again: a whole number, 0 or more. Default 3. */
  maxRetries?: number;
  /**
   * The longest `Retry-After` wait, in milliseconds, before a rate-limited request is sent again:
   * a number, 0 or more. `0` turns waiting off; `Infinity` waits as long as a Node.js timer can,
   * 2147483647 ms, and a longer `Retry-After` throws `OktopostRateLimitError`. Default 60000.
   */
  maxRateLimitWaitMs?: number;
  /**
   * Send a POST, PUT or DELETE again after a 5xx answer, as a GET is. Default `false`: the API can
   * answer 5xx after it has saved the write (a post it created, an integration action it ran), so
   * sending it again can repeat the write. Turn it on only when every write this client sends is
   * safe to repeat. With or without this option, a write is still sent again when the connection
   * was never opened, and after a 429 whose `Retry-After` fits `maxRateLimitWaitMs`.
   */
  retryWritesOnServerError?: boolean;
  /**
   * The implementation must honor the supplied AbortSignal through the response body read. An
   * error it throws on its own, an `AbortError` or `TimeoutError` included, is reported as
   * `OktopostConnectionError`; only the client's own `timeout` gives `OktopostTimeoutError`.
   */
  fetch?: typeof globalThis.fetch;
  onRequest?: (info: OktopostRequestInfo) => void;
  onResponse?: (info: OktopostResponseInfo) => void;
}

const BASE_URLS = {
  us: 'https://api.oktopost.com/v2',
  eu: 'https://eu-api.oktopost.com/v2',
};

function regionBaseUrl(region: unknown): string {
  if (typeof region !== 'string' || !Object.hasOwn(BASE_URLS, region)) {
    throw new OktopostConfigError(`region must be 'us' or 'eu', got ${describeValue(region)}`);
  }
  return BASE_URLS[region as keyof typeof BASE_URLS];
}

export class Oktopost {
  private readonly httpClient: BaseHttpClient;
  readonly account: AccountNamespace;
  readonly publishing: PublishingNamespace;
  readonly analytics: AnalyticsNamespace;
  readonly inbox: InboxNamespace;
  readonly media: MediaNamespace;
  readonly advocacy: AdvocacyNamespace;
  readonly approvals: ApprovalsNamespace;
  readonly streams: StreamsNamespace;
  readonly leads: LeadsNamespace;
  readonly events: EventsNamespace;

  constructor(config: OktopostConfig) {
    if (typeof config !== 'object' || config === null) {
      throw new OktopostConfigError('The client needs a config object with accountId and apiKey');
    }
    if (!config.accountId) {
      throw new OktopostConfigError('accountId is required');
    }
    if (!config.apiKey) {
      throw new OktopostConfigError('apiKey is required');
    }

    this.httpClient = new BaseHttpClient({
      baseUrl: config.baseUrl ?? regionBaseUrl(config.region ?? 'us'),
      accountId: config.accountId,
      apiKey: config.apiKey,
      timeout: config.timeout ?? 30_000,
      maxRetries: config.maxRetries ?? 3,
      maxRateLimitWaitMs: config.maxRateLimitWaitMs,
      retryWritesOnServerError: config.retryWritesOnServerError,
      fetch: config.fetch,
      onRequest: config.onRequest,
      onResponse: config.onResponse,
    });

    this.account = new AccountNamespace(this.httpClient);
    this.media = new MediaNamespace(this.httpClient);
    this.publishing = new PublishingNamespace(this.httpClient, {
      media: this.media.media,
      uploads: this.media.uploads,
    });
    this.analytics = new AnalyticsNamespace(this.httpClient);
    this.inbox = new InboxNamespace(this.httpClient);
    this.advocacy = new AdvocacyNamespace(this.httpClient);
    this.approvals = new ApprovalsNamespace(this.httpClient);
    this.streams = new StreamsNamespace(this.httpClient);
    this.leads = new LeadsNamespace(this.httpClient);
    this.events = new EventsNamespace(this.httpClient);
  }

  async me(): Promise<MeResponse> {
    return this.httpClient.get<MeResponse>('/me');
  }

  getHttpClient(): BaseHttpClient {
    return this.httpClient;
  }
}
