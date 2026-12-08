import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type { ConversionTag, ConversionTagListParams } from '../../types/account.js';

export class ConversionTagsResource extends BaseResource {
  async list(
    params?: ConversionTagListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<ConversionTag>> {
    return this.body<PaginatedApiResponse<ConversionTag>>(
      'GET',
      path`/conversion-tag`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<ConversionTagListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<ConversionTag, void, undefined> {
    yield* this.autoPaginate<ConversionTag>(path`/conversion-tag`, params, options);
  }
}
