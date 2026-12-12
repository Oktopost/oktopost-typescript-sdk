import { BaseResource } from '../base-resource.js';
import { extendParams } from '../extend-params.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type {
  WorkflowItem,
  WorkflowItemListParams,
  WorkflowItemListResponse,
  CreateWorkflowItemParams,
  ApproveRejectParams,
} from '../../types/approvals.js';

/**
 * The posts, messages and stories on the workflow steps where the API user is an approver, for an
 * account that has approval workflows. Without one the items of `list()` have an empty `Id` and
 * cannot be approved or rejected here.
 *
 * Check `Status` before you approve: `list()` also returns the rejected items and those whose time
 * passed (`expired`). Every `id` here is the id of the post, message or story itself, not the `Id`
 * of the workflow item.
 */
export class WorkflowItemsResource extends BaseResource {
  /**
   * Pages with `_page` and `_count`. There is no `listAll()`. For an account without workflows ask
   * for one page, with `_count` up to 1000.
   */
  async list(
    params?: WorkflowItemListParams,
    options?: CallOptions,
  ): Promise<WorkflowItemListResponse> {
    return this.page<WorkflowItemListResponse>(
      'GET',
      path`/workflow-item`,
      { query: params },
      options,
    );
  }

  /**
   * Submits a post or a message to a workflow. One that is already in a workflow stays there, and
   * the call resolves to its item. Do not send one that a workflow has already approved.
   */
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
   * Approves the step the item is on. The approval of the last step approves the post, message or
   * story; before that the item moves to the next step. On a step with `MustBeApprovedByEveryone`
   * the item stays until every approver has approved it.
   *
   * When the API user is not an approver of that step, nothing is approved: a post is a 400, while
   * a message or a story resolves to its unchanged item, with the `note` saved. A post that no
   * longer waits for this user's approval, or whose time passed more than an hour ago, is a 400
   * too. Approve a message or a story only once.
   *
   * Resolves to the item as it stands after the approval. For a post it can be `undefined`,
   * although the approval went through: the API sends no item once the post no longer waits for
   * this user's approval.
   */
  async approve(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem | undefined> {
    const response = await this.send<{ Data?: WorkflowItem }>(
      'POST',
      path`/workflow-item/${id}`,
      { body: extendParams(params, { isApprove: 1 }) },
      options,
    );
    return response.body.Data;
  }

  /**
   * Rejects the post, message or story, and sends its item back to the previous step, if there is
   * one. An approver of the last step can also reject a message or a story that is already
   * approved. When the API user is not an approver of the step the item is on, nothing is rejected:
   * a post is a 400, while a message or a story resolves to its unchanged item, with the `note`
   * saved.
   *
   * Resolves to the item as it stands after the rejection. For a post it can be `undefined`,
   * although the rejection went through: the API sends no item once the post no longer waits for
   * this user's approval.
   */
  async reject(
    id: string,
    params?: ApproveRejectParams,
    options?: CallOptions,
  ): Promise<WorkflowItem | undefined> {
    const response = await this.send<{ Data?: WorkflowItem }>(
      'POST',
      path`/workflow-item/${id}`,
      { body: extendParams(params, { isApprove: 0 }) },
      options,
    );
    return response.body.Data;
  }

  /**
   * Takes a post, message or story the API user submitted out of its workflow and turns it back
   * into a draft. For one that another user submitted, the API answers success and changes nothing.
   * A post that does not wait for the API user's approval is a 400.
   */
  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send('DELETE', path`/workflow-item/${id}`, undefined, options);
  }
}
