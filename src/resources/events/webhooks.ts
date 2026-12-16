import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
import type {
  WebhookConfig,
  WebhookConfigListItem,
  WebhookConfigListParams,
  CreateWebhookConfigParams,
  UpdateWebhookConfigParams,
} from '../../types/events.js';

export class WebhookConfigsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<WebhookConfig> {
    return this.field<{ Webhook: WebhookConfig }>(
      'GET',
      path`/webhook/${id}`,
      'Webhook',
      undefined,
      options,
    );
  }

  async list(
    params?: WebhookConfigListParams,
    options?: CallOptions,
  ): Promise<Page<WebhookConfigListItem>> {
    return this.page<Page<WebhookConfigListItem>>(
      'GET',
      path`/webhook`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<WebhookConfigListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<WebhookConfigListItem, void, undefined> {
    yield* this.autoPaginate<WebhookConfigListItem>(path`/webhook`, params, options);
  }

  /**
   * To change a webhook, use `update()` rather than `delete()` and `create()`. After creating one
   * again for the event and URL of a deleted one, take its id from `list({ url, event })`.
   */
  async create(params: CreateWebhookConfigParams, options?: CallOptions): Promise<WebhookConfig> {
    return this.field<{ Webhook: WebhookConfig }>(
      'POST',
      path`/webhook`,
      'Webhook',
      { body: params },
      options,
    );
  }

  /** An unknown id is a 500 with the code `Webhook.NotExists`, where `get()` gives a 404. */
  async update(
    id: string,
    params: UpdateWebhookConfigParams,
    options?: CallOptions,
  ): Promise<WebhookConfig> {
    return this.field<{ Webhook: WebhookConfig }>(
      'POST',
      path`/webhook/${id}`,
      'Webhook',
      { body: params },
      options,
    );
  }

  /** An unknown id is a 500 with the code `Webhook.NotExists`, where `get()` gives a 404. */
  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/webhook/${id}`, undefined, options);
  }
}
