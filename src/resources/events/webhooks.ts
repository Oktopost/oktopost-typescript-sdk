import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  WebhookConfig,
  WebhookConfigListParams,
  CreateWebhookConfigParams,
  UpdateWebhookConfigParams,
} from '../../types/events.js';

export class WebhookConfigsResource extends BaseResource {
  async get(id: string): Promise<WebhookConfig> {
    return this.field<{ Webhook: WebhookConfig }>('GET', path`/webhook/${id}`, 'Webhook');
  }

  async list(params?: WebhookConfigListParams): Promise<PaginatedApiResponse<WebhookConfig>> {
    return this.body<PaginatedApiResponse<WebhookConfig>>('GET', path`/webhook`, {
      query: params,
    });
  }

  async *listAll(
    params?: Omit<WebhookConfigListParams, '_page' | '_count'>,
  ): AsyncGenerator<WebhookConfig, void, undefined> {
    yield* this.autoPaginate<WebhookConfig>(path`/webhook`, params);
  }

  async create(params: CreateWebhookConfigParams): Promise<WebhookConfig> {
    return this.field<{ Webhook: WebhookConfig }>('POST', path`/webhook`, 'Webhook', {
      body: params,
    });
  }

  async update(id: string, params: UpdateWebhookConfigParams): Promise<WebhookConfig> {
    return this.field<{ Webhook: WebhookConfig }>('POST', path`/webhook/${id}`, 'Webhook', {
      body: params,
    });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/webhook/${id}`);
  }
}
