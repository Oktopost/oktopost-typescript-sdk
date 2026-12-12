import { BaseResource } from '../base-resource.js';
import { toMap } from '../empty-values.js';
import type { CallOptions } from '../../http/base-client.js';
import { path, requireId } from '../../http/path.js';
import type { WorkflowItemNote, WorkflowItemNoteListResponse } from '../../types/approvals.js';

type SentNoteList = Omit<WorkflowItemNoteListResponse, 'Authors'> & {
  Authors: WorkflowItemNoteListResponse['Authors'] | [];
};

/**
 * The notes on a post, message or story in a workflow. `itemId` is the id of the post, message or
 * story, not the `Id` of the workflow item. For a post that does not wait for the API user's
 * approval, the API answers 400.
 */
export class WorkflowItemNotesResource extends BaseResource {
  /** The latest 99 notes, oldest first. */
  async list(itemId: string, options?: CallOptions): Promise<WorkflowItemNoteListResponse> {
    const { Authors, ...notes } = await this.fields<SentNoteList>(
      'GET',
      path`/workflow-item-note`,
      { query: { id: requireId(itemId, 'send itemId of GET /workflow-item-note') } },
      options,
    );
    return { ...notes, Authors: toMap(Authors) };
  }

  /** `note` is 1 to 999 bytes. */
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
