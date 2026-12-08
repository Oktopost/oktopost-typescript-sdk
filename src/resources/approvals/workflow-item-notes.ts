import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path, requireId } from '../../http/path.js';
import type { WorkflowItemNote, WorkflowItemNoteListResponse } from '../../types/approvals.js';

type SentNoteList = Omit<WorkflowItemNoteListResponse, 'Authors'> & {
  Authors: WorkflowItemNoteListResponse['Authors'] | [];
};

export class WorkflowItemNotesResource extends BaseResource {
  async list(itemId: string, options?: CallOptions): Promise<WorkflowItemNoteListResponse> {
    const { Authors, ...notes } = await this.fields<SentNoteList>(
      'GET',
      path`/workflow-item-note`,
      { query: { id: requireId(itemId, 'send itemId of GET /workflow-item-note') } },
      options,
    );
    return { ...notes, Authors: Array.isArray(Authors) ? {} : Authors };
  }

  async create(itemId: string, note: string, options?: CallOptions): Promise<WorkflowItemNote> {
    const [created] = await this.field<{ Notes: [WorkflowItemNote] }>(
      'POST',
      path`/workflow-item-note/${itemId}`,
      'Notes',
      { body: { note } },
      options,
    );
    return created;
  }
}
