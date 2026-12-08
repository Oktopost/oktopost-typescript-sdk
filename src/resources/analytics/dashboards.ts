import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type {
  Dashboard,
  DashboardListItem,
  DashboardListParams,
  DashboardListResponse,
  DashboardReportData,
  DashboardReportParams,
} from '../../types/analytics.js';

export class DashboardsResource extends BaseResource {
  async list(params?: DashboardListParams, options?: CallOptions): Promise<DashboardListResponse> {
    return this.body<DashboardListResponse>('GET', path`/dashboard`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<DashboardListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<DashboardListItem, void, undefined> {
    yield* this.autoPaginate<DashboardListItem>(path`/dashboard`, params, options);
  }

  async get(id: string, options?: CallOptions): Promise<Dashboard> {
    return this.field<{ Dashboard: Dashboard }>(
      'GET',
      path`/dashboard/${id}`,
      'Dashboard',
      undefined,
      options,
    );
  }

  async getReportData(
    dashboardId: string,
    params: DashboardReportParams,
    options?: CallOptions,
  ): Promise<DashboardReportData> {
    return this.body<DashboardReportData>(
      'GET',
      path`/dashboard/${dashboardId}/report`,
      { query: params },
      options,
    );
  }
}
