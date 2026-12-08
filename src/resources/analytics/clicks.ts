import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type { Click, ClickListParams } from '../../types/analytics.js';

export class ClicksResource extends BaseResource {
  async list(
    params?: ClickListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<Click>> {
    return this.body<PaginatedApiResponse<Click>>('GET', path`/click`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<ClickListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<Click, void, undefined> {
    yield* this.autoPaginate<Click>(path`/click`, params, options, 200);
  }
}
