import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { ReplaceLeadLinkParams } from '../../types/leads.js';

export class LeadLinksResource extends BaseResource {
  async replace(params: ReplaceLeadLinkParams, options?: CallOptions): Promise<void> {
    await this.send('POST', path`/lead-link-replace`, { body: params }, options);
  }
}
