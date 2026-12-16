import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import { unwrapTotal, unwrapList } from '../../http/unwrap.js';
import type { Page } from '../../types/common.js';
import type { ExportDetail, ExportItem, ExportListParams } from '../../types/analytics.js';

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

  /** `Items` holds the exports the API sends as `Exports`. */
  async list(params?: ExportListParams, options?: CallOptions): Promise<Page<ExportItem>> {
    const response = await this.send<{ Exports: ExportItem[]; Total: number }>(
      'GET',
      path`/bi-export`,
      { query: params },
      options,
    );
    return { Items: unwrapList(response, 'Exports'), Total: unwrapTotal(response) };
  }
}
