import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { Workflow, WorkflowListParams, WorkflowGetParams } from '../../types/approvals.js';

export class WorkflowsResource extends BaseResource {
  async get(id: string, params?: WorkflowGetParams, options?: CallOptions): Promise<Workflow> {
    return this.fields<Workflow>('GET', path`/workflow/${id}`, { query: params }, options);
  }

  async list(params?: WorkflowListParams, options?: CallOptions): Promise<Workflow[]> {
    return this.field<{ Items: Workflow[] }>(
      'GET',
      path`/workflow`,
      'Items',
      { query: params },
      options,
    );
  }
}
