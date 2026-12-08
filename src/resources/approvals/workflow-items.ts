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

  /**
   * Resolves to the item as it stands after the approval, or to `undefined` when the API sends no
   * item. Only a post item can come back without one: when the approval completes it, or leaves it
   * in a state you cannot approve (a middle step whose next step you do not approve, or the first
   * approval of a step everyone must approve). An API bug looks the post's workflow row up by its
   * message id (`ItemQuery.php:470`); a message or story item always comes back.
   */
  async approve(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem | undefined> {
    const response = await this.body<{ Data?: WorkflowItem }>(
      'POST',
      path`/workflow-item/${id}`,
      { body: { ...params, isApprove: 1 } },
      options,
    );
    return response.Data;
  }

  /**
   * Resolves to the item as it stands after the rejection, or to `undefined` when the API sends no
   * item. Only a post item can come back without one: unless the rejection moves it back to a step
   * you approve, the API looks the post's workflow row up by its message id and finds none
   * (`ItemQuery.php:470`, reached through `Reject.php:132-142,183-217`). That covers a rejection at
   * the first step, back to a step you do not approve, or of an item already on a step you do not
   * approve.
   */
  async reject(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem | undefined> {
    const response = await this.body<{ Data?: WorkflowItem }>(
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
