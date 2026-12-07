import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  Campaign,
  CampaignListItem,
  CampaignListParams,
  CampaignGetParams,
  CreateCampaignParams,
  UpdateCampaignParams,
} from '../../types/publishing.js';

export class CampaignsResource extends BaseResource {
  async get(id: string, params?: CampaignGetParams): Promise<Campaign> {
    return this.field<{ Campaign: Campaign }>('GET', path`/campaign/${id}`, 'Campaign', {
      query: params,
    });
  }

  async list(params?: CampaignListParams): Promise<PaginatedApiResponse<CampaignListItem>> {
    return this.body<PaginatedApiResponse<CampaignListItem>>('GET', path`/campaign`, {
      query: params,
    });
  }

  async *listAll(
    params?: Omit<CampaignListParams, '_page' | '_count'>,
  ): AsyncGenerator<CampaignListItem, void, undefined> {
    yield* this.autoPaginate<CampaignListItem>(path`/campaign`, params);
  }

  async create(params: CreateCampaignParams): Promise<Campaign> {
    return this.field<{ Campaign: Campaign }>('POST', path`/campaign`, 'Campaign', {
      body: params,
    });
  }

  async update(id: string, params: UpdateCampaignParams): Promise<Campaign> {
    return this.field<{ Campaign: Campaign }>('POST', path`/campaign/${id}`, 'Campaign', {
      body: params,
    });
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/campaign/${id}`);
  }
}
