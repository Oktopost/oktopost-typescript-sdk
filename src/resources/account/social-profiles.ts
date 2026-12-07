import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  SocialProfile,
  SocialProfileListParams,
  UpdateSocialProfileParams,
  TargetingPreset,
  TargetingPresetListParams,
} from '../../types/account.js';

export class SocialProfilesResource extends BaseResource {
  async get(id: string): Promise<SocialProfile> {
    return this.field<{ Credential: SocialProfile }>('GET', path`/credential/${id}`, 'Credential');
  }

  async list(params?: SocialProfileListParams): Promise<PaginatedApiResponse<SocialProfile>> {
    return this.body<PaginatedApiResponse<SocialProfile>>('GET', path`/credential`, {
      query: params,
    });
  }

  async update(id: string, params: UpdateSocialProfileParams): Promise<SocialProfile> {
    return this.field<{ Credential: SocialProfile }>(
      'POST',
      path`/credential/${id}`,
      'Credential',
      {
        body: params,
      },
    );
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/credential/${id}`);
  }

  async listTargetingPresets(
    id: string,
    params?: TargetingPresetListParams,
  ): Promise<PaginatedApiResponse<TargetingPreset>> {
    return this.body<PaginatedApiResponse<TargetingPreset>>(
      'GET',
      path`/credential/${id}/targeting-presets`,
      { query: params },
    );
  }
}
