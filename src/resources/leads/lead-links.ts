import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { ReplaceLeadLinkParams } from '../../types/leads.js';

export class LeadLinksResource extends BaseResource {
  /**
   * Unlinks the lead from every record of the integration, not only from `linkedRecordId`, and
   * links it to `newLinkedRecordId`.
   */
  async replace(params: ReplaceLeadLinkParams, options?: CallOptions): Promise<void> {
    await this.send('POST', path`/lead-link-replace`, { body: params }, options);
  }
}
