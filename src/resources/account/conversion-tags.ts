import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { PaginatedApiResponse } from '../../types/common.js';
import type { ConversionTag } from '../../types/account.js';

export class ConversionTagsResource extends BaseResource {
  async list(options?: CallOptions): Promise<PaginatedApiResponse<ConversionTag>> {
    return this.body<PaginatedApiResponse<ConversionTag>>(
      'GET',
      path`/conversion-tag`,
      undefined,
      options,
    );
  }
}
