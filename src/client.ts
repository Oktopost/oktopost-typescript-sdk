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
import type { MeResponse } from './types/common.js';

export type { OktopostConfig };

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
    this.httpClient = new BaseHttpClient(resolveClientConfig(config));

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

  async me(options?: CallOptions): Promise<MeResponse> {
    return this.httpClient.get<MeResponse>(path`/me`, undefined, options);
  }

  getHttpClient(): BaseHttpClient {
    return this.httpClient;
  }
}
