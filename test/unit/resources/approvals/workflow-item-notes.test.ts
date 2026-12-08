import { describe, it, expect, expectTypeOf } from 'vitest';
import type { WorkflowItemNote } from '../../../../src/types/approvals.js';
import { WorkflowItemNotesResource } from '../../../../src/resources/approvals/workflow-item-notes.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';

describe('WorkflowItemNotesResource', () => {
  it('list calls GET /workflow-item-note with id param', async () => {
    const http = createMockHttpClient();
    const notes = new WorkflowItemNotesResource(http);
    const mockResponse = { Authors: {}, Notes: [{ Id: 'n1', Text: 'hello' }] };
    (http.get as any).mockResolvedValue(mockResponse);

    const result = await notes.list('wi1');

    expect(http.get).toHaveBeenCalledWith('/workflow-item-note', { id: 'wi1' });
    expect(result).toEqual(mockResponse);
  });
});

describe('approvals.workflowItemNotes.create at the fetch boundary', () => {
  it('resolves to the note the API created', async () => {
    // WorkflowItemNoteController.php:121 answers ['Notes' => [Mapper::getArrayFor($note)]].
    const note = {
      Id: '0nt000000000002',
      Created: '2026-12-07 09:30:00',
      Modified: '2026-12-07 09:30:00',
      AccountId: '001000000000001',
      UserId: '00A000000000001',
      Status: 'active',
      EntityId: '004000000000001',
      Text: 'My note',
      AdditionalData: null,
    };
    const api = createFakeApi([{ Result: true, Notes: [note] }]);

    const result = await api.client.approvals.workflowItemNotes.create(
      '004000000000001',
      'My note',
    );

    expect(api.requests[0]).toMatchObject({
      method: 'POST',
      url: 'https://api.oktopost.com/v2/workflow-item-note/004000000000001',
      body: 'note=My+note',
    });
    expect(result).toEqual(note);
    expectTypeOf(result).toEqualTypeOf<WorkflowItemNote>();
  });
});

describe('approvals.workflowItemNotes.list at the fetch boundary', () => {
  it('an item without notes has no authors, as an empty map', async () => {
    // WorkflowItemNoteController.php:87 starts from ['Authors' => [], 'Notes' => []] and fills them
    // only when there are notes, so PHP's empty array arrives as [].
    const api = createFakeApi([{ Result: true, Authors: [], Notes: [] }]);

    const result = await api.client.approvals.workflowItemNotes.list('004000000000001');

    expect(api.requests[0].url).toBe(
      'https://api.oktopost.com/v2/workflow-item-note?id=004000000000001',
    );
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
    const note = {
      Id: '0nt000000000001',
      Created: '2026-12-07 09:30:00',
      Modified: '2026-12-07 09:30:00',
      AccountId: '001000000000001',
      UserId: author.Id,
      Status: 'active',
      EntityId: '004000000000001',
      Text: 'My note',
      AdditionalData: null,
    };
    const sent = { Result: true, Authors: { [author.Id]: author }, Notes: [note] };
    const api = createFakeApi([sent]);

    const result = await api.client.approvals.workflowItemNotes.list('004000000000001');

    expect(result).toEqual({ Authors: { [author.Id]: author }, Notes: [note] });
  });
});
