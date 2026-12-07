import { BaseResource } from '../base-resource.js';
import { OktopostError } from '../../http/errors.js';
import { unwrap } from '../../http/unwrap.js';
import type { BaseApiResponse } from '../../types/common.js';
import type {
  LeadActivity,
  LeadActivityListParams,
  LeadActivityListResponse,
} from '../../types/leads.js';

const MAX_PAGE_SIZE = 100;

export class LeadActivitiesResource extends BaseResource {
  async list(params?: LeadActivityListParams): Promise<LeadActivityListResponse> {
    return this.httpClient.get<LeadActivityListResponse>('/lead-activity', params);
  }

  async *listAll(
    params?: Omit<LeadActivityListParams, '_count' | 'next'>,
  ): AsyncGenerator<LeadActivity, void, undefined> {
    let next: string | undefined;
    let oldestDate: string | undefined;
    do {
      const page = await this.list({ ...params, _count: MAX_PAGE_SIZE, next });
      const items = unwrap(page, 'Items');
      if (items.length === 0) return;
      // The API sends ActivityDate as YYYY-MM-DD HH:MM:SS, newest first, so string order is date order.
      if (oldestDate !== undefined && items[0].ActivityDate > oldestDate) {
        throw new OktopostError(
          `GET /lead-activity did not apply next: the page after activities dated ${oldestDate} starts at ${items[0].ActivityDate}, so the API started the list over`,
        );
      }
      yield* items;
      oldestDate = items[items.length - 1].ActivityDate;
      next = page.Next;
    } while (next);
  }

  async delete(id: string, leadId: string): Promise<BaseApiResponse> {
    return this.httpClient.delete<BaseApiResponse>(`/lead-activity/${id}`, { leadId });
  }
}
