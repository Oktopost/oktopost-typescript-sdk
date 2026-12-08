import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Campaign,
  CampaignListItem,
  CreatedCampaign,
  CampaignListParams,
  CampaignGetParams,
  CreateCampaignParams,
  UpdateCampaignParams,
} from '../../types/publishing.js';

export class CampaignsResource extends BaseResource {
  async get(id: string, params?: CampaignGetParams, options?: CallOptions): Promise<Campaign> {
    return this.field<{ Campaign: Campaign }>(
      'GET',
      path`/campaign/${id}`,
      'Campaign',
      { query: params },
      options,
    );
  }

  async list(
    params?: CampaignListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<CampaignListItem>> {
    return this.body<PaginatedApiResponse<CampaignListItem>>(
      'GET',
      path`/campaign`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<CampaignListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CampaignListItem, void, undefined> {
    yield* this.autoPaginate<CampaignListItem>(path`/campaign`, params, options);
  }

  async create(params: CreateCampaignParams, options?: CallOptions): Promise<CreatedCampaign> {
    return this.field<{ Campaign: CreatedCampaign }>(
      'POST',
      path`/campaign`,
      'Campaign',
      { body: params },
      options,
    );
  }

  async update(id: string, params: UpdateCampaignParams, options?: CallOptions): Promise<Campaign> {
    return this.field<{ Campaign: Campaign }>(
      'POST',
      path`/campaign/${id}`,
      'Campaign',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/campaign/${id}`, undefined, options);
  }
}
