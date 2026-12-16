import { BaseResource } from '../base-resource.js';
import { toMap } from '../empty-values.js';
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

type SentDashboard = Omit<Dashboard, 'Filters'> & { Filters: Dashboard['Filters'] | [] };

type SentReportData = Omit<DashboardReportData, 'Entities' | 'Extended'> & {
  Entities?: DashboardReportData['Entities'] | [];
  Extended?: SentReportData;
};

function toDashboard({ Filters, ...dashboard }: SentDashboard): Dashboard {
  return { ...dashboard, Filters: toMap(Filters) };
}

function toReportData({ Entities, Extended, ...data }: SentReportData): DashboardReportData {
  return {
    ...data,
    ...(Entities !== undefined && { Entities: toMap(Entities) }),
    ...(Extended !== undefined && { Extended: toReportData(Extended) }),
  };
}

export class DashboardsResource extends BaseResource {
  async list(params?: DashboardListParams, options?: CallOptions): Promise<DashboardListResponse> {
    return this.page<DashboardListResponse>('GET', path`/dashboard`, { query: params }, options);
  }

  async *listAll(
    params?: Omit<DashboardListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<DashboardListItem, void, undefined> {
    yield* this.autoPaginate<DashboardListItem>(path`/dashboard`, params, options);
  }

  async get(id: string, options?: CallOptions): Promise<Dashboard> {
    return toDashboard(
      await this.field<{ Dashboard: SentDashboard }>(
        'GET',
        path`/dashboard/${id}`,
        'Dashboard',
        undefined,
        options,
      ),
    );
  }

  async getReportData(
    dashboardId: string,
    params: DashboardReportParams,
    options?: CallOptions,
  ): Promise<DashboardReportData> {
    return toReportData(
      await this.fields<SentReportData>(
        'GET',
        path`/dashboard/${dashboardId}/report`,
        ['Data'],
        { query: params },
        options,
      ),
    );
  }
}
