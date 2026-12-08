import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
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
  ): Promise<PaginatedApiResponse<WebhookConfigListItem>> {
    return this.body<PaginatedApiResponse<WebhookConfigListItem>>(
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

  async create(params: CreateWebhookConfigParams, options?: CallOptions): Promise<WebhookConfig> {
    return this.field<{ Webhook: WebhookConfig }>(
      'POST',
      path`/webhook`,
      'Webhook',
      { body: params },
      options,
    );
  }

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

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/webhook/${id}`, undefined, options);
  }
}
