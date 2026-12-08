import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type {
  WorkflowItem,
  WorkflowItemListParams,
  WorkflowItemListResponse,
  CreateWorkflowItemParams,
  ApproveRejectParams,
} from '../../types/approvals.js';

export class WorkflowItemsResource extends BaseResource {
  /**
   * Pages with `_page` and `_count`. There is no `listAll()`: for an account without workflows the
   * API ignores `_page` and answers every page with the first items, so paging to `Total` would
   * repeat them.
   */
  async list(
    params?: WorkflowItemListParams,
    options?: CallOptions,
  ): Promise<WorkflowItemListResponse> {
    return this.body<WorkflowItemListResponse>(
      'GET',
      path`/workflow-item`,
      { query: params },
      options,
    );
  }

  async create(params: CreateWorkflowItemParams, options?: CallOptions): Promise<WorkflowItem> {
    return this.field<{ Data: WorkflowItem }>(
      'POST',
      path`/workflow-item`,
      'Data',
      { body: params },
      options,
    );
  }

  async approve(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem> {
    const response = await this.body<{ Data: WorkflowItem }>(
      'POST',
      path`/workflow-item/${id}`,
      { body: { ...params, isApprove: 1 } },
      options,
    );
    return response.Data;
  }

  async reject(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem> {
    const response = await this.body<{ Data: WorkflowItem }>(
      'POST',
      path`/workflow-item/${id}`,
      { body: { ...params, isApprove: 0 } },
      options,
    );
    return response.Data;
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('DELETE', path`/workflow-item/${id}`, undefined, options);
  }
}
