import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type { ReplaceLeadLinkParams } from '../../types/leads.js';

export class LeadLinksResource extends BaseResource {
  async replace(params: ReplaceLeadLinkParams): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/lead-link-replace`, { body: params });
  }
}
