import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { FollowerDataPoint, FollowersParams } from '../../types/analytics.js';

export class FollowersResource extends BaseResource {
  /**
   * For Facebook, Instagram, LinkedIn, TikTok, X (Twitter) and YouTube profiles. The days come in
   * no set order: sort them by `HistoryDate`.
   */
  async get(
    credentialId: string,
    params?: FollowersParams,
    options?: CallOptions,
  ): Promise<FollowerDataPoint[]> {
    return this.field<{ Data: FollowerDataPoint[] }>(
      'GET',
      path`/followers/${credentialId}`,
      'Data',
      { query: params },
      options,
    );
  }
}
