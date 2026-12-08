import { BaseResource } from '../base-resource.js';
import { path, requireId } from '../../http/path.js';
import type { BaseApiResponse } from '../../types/common.js';
import type { WorkflowItemNoteListResponse } from '../../types/approvals.js';

export class WorkflowItemNotesResource extends BaseResource {
  async list(itemId: string): Promise<WorkflowItemNoteListResponse> {
    return this.body<WorkflowItemNoteListResponse>('GET', path`/workflow-item-note`, {
      query: { id: requireId(itemId, 'send itemId of GET /workflow-item-note') },
    });
  }

  async create(itemId: string, note: string): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>('POST', path`/workflow-item-note/${itemId}`, {
      body: { note },
    });
  }
}
