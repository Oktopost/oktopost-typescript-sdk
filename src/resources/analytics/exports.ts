import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrap } from '../../http/unwrap.js';
import type { ExportItem, ExportDetail, ExportListParams } from '../../types/analytics.js';

export class ExportsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<ExportDetail> {
    return this.field<{ Export: ExportDetail }>(
      'GET',
      path`/bi-export/${id}`,
      'Export',
      undefined,
      options,
    );
  }

  async list(
    params?: ExportListParams,
    options?: CallOptions,
  ): Promise<{ Exports: ExportItem[]; Total: number }> {
    const response = await this.send<{ Exports: ExportItem[]; Total: number }>(
      'GET',
      path`/bi-export`,
      { query: params },
      options,
    );
    return { Exports: unwrap(response, 'Exports'), Total: unwrap(response, 'Total') };
  }
}
