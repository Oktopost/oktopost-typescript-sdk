import { describe, it, expect, expectTypeOf } from 'vitest';
import type { WorkflowItemNote } from '../../../../src/types/approvals.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { id } from '../../../helpers/id.js';

const API = 'https://api.oktopost.com/v2';

// Mapper::getArrayFor($note) of a workflow note (WorkflowItemNoteController.php:93,121).
function note(n: number) {
  return {
    Id: id('0nt', n),
    Created: '2026-12-07 09:30:00',
    Modified: '2026-12-07 09:30:00',
    AccountId: '001000000000001',
    UserId: '00A000000000001',
    Status: 'active',
    EntityId: '004000000000001',
    Text: 'My note',
    AdditionalData: null,
  };
}

describe('approvals.workflowItemNotes.create at the fetch boundary', () => {
  it('resolves to the note the API created', async () => {
    // WorkflowItemNoteController.php:100-122 answers ['Notes' => [Mapper::getArrayFor($note)]].
    const created = note(2);
    const api = createFakeApi([{ Result: true, Notes: [created] }]);

    const result = await api.client.approvals.workflowItemNotes.create(
      '004000000000001',
      'My note',
    );

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/workflow-item-note/004000000000001`,
        body: 'note=My+note',
      },
    ]);
    expect(result).toEqual(created);
    expectTypeOf(result).toEqualTypeOf<WorkflowItemNote>();
  });
});

describe('approvals.workflowItemNotes.list at the fetch boundary', () => {
  it('an item without notes has no authors, as an empty map', async () => {
    // WorkflowItemNoteController.php:87 starts from ['Authors' => [], 'Notes' => []] and fills them
    // only when there are notes, so PHP's empty array arrives as [].
    const api = createFakeApi([{ Result: true, Authors: [], Notes: [] }]);

    const result = await api.client.approvals.workflowItemNotes.list('004000000000001');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow-item-note?id=004000000000001`, body: undefined },
    ]);
    expect(result).toEqual({ Authors: {}, Notes: [] });
  });

  it('keeps the authors of an item with notes, keyed by user id', async () => {
    // getNotesAuthors keys User::getMinimumData() by user id (WorkflowItemNoteController.php:57-70).
    const author = {
      Id: '00A000000000001',
      Name: 'Ann Lee',
      Email: 'ann@example.com',
      LastLogin: '2026-12-07 08:00:00',
    };
    const notes = [note(1), note(2)];
    const api = createFakeApi([{ Result: true, Authors: { [author.Id]: author }, Notes: notes }]);

    const result = await api.client.approvals.workflowItemNotes.list('004000000000001');

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow-item-note?id=004000000000001`, body: undefined },
    ]);
    expect(result).toEqual({ Authors: { [author.Id]: author }, Notes: notes });
  });
});
