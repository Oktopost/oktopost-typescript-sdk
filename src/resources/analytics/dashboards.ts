import { BaseResource } from '../base-resource.js';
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
  async list(params?: DashboardListParams): Promise<DashboardListResponse> {
    return this.body<DashboardListResponse>('GET', path`/dashboard`, { query: params });
  }

  async *listAll(
    params?: Omit<DashboardListParams, '_page' | '_count'>,
  ): AsyncGenerator<DashboardListItem, void, undefined> {
    yield* this.autoPaginate<DashboardListItem>(path`/dashboard`, params);
  }

  async get(id: string): Promise<Dashboard> {
    return this.field<{ Dashboard: Dashboard }>('GET', path`/dashboard/${id}`, 'Dashboard');
  }

  async getReportData(
    dashboardId: string,
    params: DashboardReportParams,
  ): Promise<DashboardReportData> {
    return this.body<DashboardReportData>('GET', path`/dashboard/${dashboardId}/report`, {
      query: params,
    });
  }
}
