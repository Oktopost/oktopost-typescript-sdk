import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import { unwrap } from '../../http/unwrap.js';
import type { ExportItem, ExportDetail, ExportListParams } from '../../types/analytics.js';

export class ExportsResource extends BaseResource {
  async get(id: string): Promise<ExportDetail> {
    return this.field<{ Export: ExportDetail }>('GET', path`/bi-export/${id}`, 'Export');
  }

  async list(params?: ExportListParams): Promise<{ Exports: ExportItem[]; Total: number }> {
    const response = await this.send<{ Exports: ExportItem[]; Total: number }>(
      'GET',
      path`/bi-export`,
      { query: params },
    );
    return { Exports: unwrap(response, 'Exports'), Total: unwrap(response, 'Total') };
  }
}
