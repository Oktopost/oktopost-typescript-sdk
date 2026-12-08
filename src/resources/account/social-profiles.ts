import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Page } from '../../types/common.js';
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
  ): Promise<Page<SocialProfile>> {
    return this.page<Page<SocialProfile>>('GET', path`/credential`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<SocialProfileListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<SocialProfile, void, undefined> {
    yield* this.autoPaginate<SocialProfile>(path`/credential`, params, options);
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

  /**
   * Removes the profile from the account and resolves to it as the API left it: `Status` is
   * `deleted`, unless the API kept the profile, hidden, for the ad accounts or advocates connected to
   * it (`Credential::setDeleteFlags`).
   */
  async delete(id: string, options?: CallOptions): Promise<SocialProfile> {
    return this.field<{ Credential: SocialProfile }>(
      'DELETE',
      path`/credential/${id}`,
      'Credential',
      undefined,
      options,
    );
  }

  /** Only a LinkedIn company page has targeting presets: for any other profile the API answers 400. */
  async listTargetingPresets(
    id: string,
    params?: TargetingPresetListParams,
    options?: CallOptions,
  ): Promise<Page<TargetingPreset>> {
    return this.page<Page<TargetingPreset>>(
      'GET',
      path`/credential/${id}/targeting-presets`,
      { query: params },
      options,
    );
  }

  async *listAllTargetingPresets(
    id: string,
    options?: CallOptions,
  ): AsyncGenerator<TargetingPreset, void, undefined> {
    yield* this.autoPaginate<TargetingPreset>(
      path`/credential/${id}/targeting-presets`,
      undefined,
      options,
    );
  }
}
