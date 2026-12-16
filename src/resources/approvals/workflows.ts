import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type {
  Workflow,
  WorkflowDetail,
  WorkflowListParams,
  WorkflowGetParams,
} from '../../types/approvals.js';

export class WorkflowsResource extends BaseResource {
  async get(
    id: string,
    params?: WorkflowGetParams,
    options?: CallOptions,
  ): Promise<WorkflowDetail> {
    return this.fields<WorkflowDetail>(
      'GET',
      path`/workflow/${id}`,
      ['Id', 'Created', 'Name', 'Status'],
      { query: params },
      options,
    );
  }

  /** The workflows of the API user's teams, or all for a user with global access. */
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
