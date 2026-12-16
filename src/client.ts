import { BaseHttpClient, type CallOptions } from './http/base-client.js';
import { resolveClientConfig, type OktopostConfig } from './http/config.js';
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
import { path } from './http/path.js';
import { unwrap, withoutResult } from './http/unwrap.js';
import type { MeResponse } from './types/common.js';

export type { OktopostConfig };

export class Oktopost {
  readonly #httpClient: BaseHttpClient;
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
    const httpClient = new BaseHttpClient(resolveClientConfig(config));
    this.#httpClient = httpClient;

    this.account = new AccountNamespace(httpClient);
    this.media = new MediaNamespace(httpClient);
    this.publishing = new PublishingNamespace(httpClient);
    this.analytics = new AnalyticsNamespace(httpClient);
    this.inbox = new InboxNamespace(httpClient);
    this.advocacy = new AdvocacyNamespace(httpClient);
    this.approvals = new ApprovalsNamespace(httpClient);
    this.streams = new StreamsNamespace(httpClient);
    this.leads = new LeadsNamespace(httpClient);
    this.events = new EventsNamespace(httpClient);
  }

  /**
   * The user of the API key, and the account. Wrong credentials reject with `OktopostAuthError`.
   */
  async me(options?: CallOptions): Promise<MeResponse> {
    const response = await this.#httpClient.send<MeResponse>('GET', path`/me`, undefined, options);
    unwrap(response, 'User');
    unwrap(response, 'Account');
    return withoutResult(response.body);
  }

  /**
   * The client's raw requests, for an endpoint the SDK does not cover: `get`, `post`, `put`,
   * `delete` and `request` send a path below `baseUrl` with this client's credentials, throttle,
   * retries, timeout and hooks, take `CallOptions`, and resolve to the parsed JSON body.
   */
  getHttpClient(): BaseHttpClient {
    return this.#httpClient;
  }
}
