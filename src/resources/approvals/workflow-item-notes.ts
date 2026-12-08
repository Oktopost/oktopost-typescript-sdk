import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path, requireId } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type { WorkflowItemNoteListResponse } from '../../types/approvals.js';

export class WorkflowItemNotesResource extends BaseResource {
  async list(itemId: string, options?: CallOptions): Promise<WorkflowItemNoteListResponse> {
    return this.body<WorkflowItemNoteListResponse>(
      'GET',
      path`/workflow-item-note`,
      { query: { id: requireId(itemId, 'send itemId of GET /workflow-item-note') } },
      options,
    );
  }

  async create(itemId: string, note: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'POST',
      path`/workflow-item-note/${itemId}`,
      { body: { note } },
      options,
    );
  }
}
