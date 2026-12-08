import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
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
  async get(id: string, options?: CallOptions): Promise<SocialProfile> {
    return this.field<{ Credential: SocialProfile }>(
      'GET',
      path`/credential/${id}`,
      'Credential',
      undefined,
      options,
    );
  }

  async list(
    params?: SocialProfileListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<SocialProfile>> {
    return this.body<PaginatedApiResponse<SocialProfile>>(
      'GET',
      path`/credential`,
      { query: params },
      options,
    );
  }

  async update(
    id: string,
    params: UpdateSocialProfileParams,
    options?: CallOptions,
  ): Promise<SocialProfile> {
    return this.field<{ Credential: SocialProfile }>(
      'POST',
      path`/credential/${id}`,
      'Credential',
      { body: params },
      options,
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/credential/${id}`, undefined, options);
  }

  async listTargetingPresets(
    id: string,
    params?: TargetingPresetListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<TargetingPreset>> {
    return this.body<PaginatedApiResponse<TargetingPreset>>(
      'GET',
      path`/credential/${id}/targeting-presets`,
      { query: params },
      options,
    );
  }
}
