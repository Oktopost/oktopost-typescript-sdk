import { BaseResource } from '../base-resource.js';
import { extendParams } from '../extend-params.js';
import type { CallOptions } from '../../http/base-client.js';
import { OktopostError } from '../../http/errors.js';
import { path, requireId } from '../../http/path.js';
import { responseError, unwrap, unwrapList, withoutResult } from '../../http/unwrap.js';
import type {
  LeadActivity,
  LeadActivityListParams,
  LeadActivityListResponse,
} from '../../types/leads.js';

const MAX_PAGE_SIZE = 100;

export class LeadActivitiesResource extends BaseResource {
  async list(
    params?: LeadActivityListParams,
    options?: CallOptions,
  ): Promise<LeadActivityListResponse> {
    const response = await this.send<LeadActivityListResponse>(
      'GET',
      path`/lead-activity`,
      { query: params },
      options,
    );
    const Items = unwrapList(response, 'Items');
    if (Items.length > 0) {
      const next = unwrap(response, 'Next');
      if (typeof next !== 'string' || !next) throw responseError(response, "has no usable 'Next'");
    }
    return { ...withoutResult(response.body), Items };
  }

  async *listAll(
    params?: Omit<LeadActivityListParams, '_count' | 'next'>,
    options?: CallOptions,
  ): AsyncGenerator<LeadActivity, void, undefined> {
    let next: string | undefined;
    let oldestDate: string | undefined;
    const firstIds = new Set<string>();
    do {
      const page = await this.list(extendParams(params, { _count: MAX_PAGE_SIZE, next }), options);
      const items = page.Items;
      if (items.length === 0) return;
      // The API sends ActivityDate as YYYY-MM-DD HH:MM:SS, newest first, so string order is date order.
      if (oldestDate !== undefined && items[0].ActivityDate > oldestDate) {
        throw new OktopostError(
          `GET /lead-activity did not apply next: the page after activities dated ${oldestDate} starts at ${items[0].ActivityDate}, so the API started the list over`,
        );
      }
      const firstId = items[0].Id;
      if (firstIds.has(firstId)) {
        throw new OktopostError(
          `GET /lead-activity did not apply next: the page that starts with the activity ${firstId} came again`,
        );
      }
      firstIds.add(firstId);
      oldestDate = items[items.length - 1].ActivityDate;
      next = page.Next;
      yield* items;
    } while (next);
  }

  async delete(id: string, leadId: string, options?: CallOptions): Promise<void> {
    const activityPath = path`/lead-activity/${id}`;
    await this.send(
      'DELETE',
      activityPath,
      { query: { leadId: requireId(leadId, `send leadId of DELETE ${activityPath}`) } },
      options,
    );
  }
}
