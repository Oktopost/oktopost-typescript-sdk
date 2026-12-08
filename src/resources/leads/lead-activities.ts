import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { OktopostError } from '../../http/errors.js';
import { path } from '../../http/path.js';
import { unwrapList } from '../../http/unwrap.js';
import type { BaseApiResponse } from '../../types/common.js';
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
    return this.body<LeadActivityListResponse>(
      'GET',
      path`/lead-activity`,
      { query: params },
      options,
    );
  }

  async *listAll(
    params?: Omit<LeadActivityListParams, '_count' | 'next'>,
    options?: CallOptions,
  ): AsyncGenerator<LeadActivity, void, undefined> {
    let next: string | undefined;
    let oldestDate: string | undefined;
    do {
      const page = await this.send<LeadActivityListResponse>(
        'GET',
        path`/lead-activity`,
        { query: { ...params, _count: MAX_PAGE_SIZE, next } },
        options,
      );
      const items = unwrapList(page, 'Items');
      if (items.length === 0) return;
      // The API sends ActivityDate as YYYY-MM-DD HH:MM:SS, newest first, so string order is date order.
      if (oldestDate !== undefined && items[0].ActivityDate > oldestDate) {
        throw new OktopostError(
          `GET /lead-activity did not apply next: the page after activities dated ${oldestDate} starts at ${items[0].ActivityDate}, so the API started the list over`,
        );
      }
      yield* items;
      oldestDate = items[items.length - 1].ActivityDate;
      next = page.body.Next;
    } while (next);
  }

  async delete(id: string, leadId: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'DELETE',
      path`/lead-activity/${id}`,
      { query: { leadId } },
      options,
    );
  }
}
