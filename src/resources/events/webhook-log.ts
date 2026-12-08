import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type { WebhookLogEntry } from '../../types/events.js';

export class WebhookLogResource extends BaseResource {
  async list(
    webhookId: string,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<WebhookLogEntry>> {
    return this.body<PaginatedApiResponse<WebhookLogEntry>>(
      'GET',
      path`/webhook-log/${webhookId}`,
      undefined,
      options,
    );
  }
}
