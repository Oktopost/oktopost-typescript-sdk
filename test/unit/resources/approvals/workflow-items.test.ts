import { describe, it, expect, expectTypeOf } from 'vitest';
import { WorkflowItemsResource } from '../../../../src/resources/approvals/workflow-items.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import type {
  WorkflowApprovalAction,
  WorkflowItem,
  WorkflowItemListParams,
} from '../../../../src/types/approvals.js';

describe('WorkflowItemsResource', () => {
  it('create calls POST /workflow-item and returns Data', async () => {
    const http = createMockHttpClient();
    const items = new WorkflowItemsResource(http);
    const mockItem = { Id: 'wi1', Status: 'pending' };
    (http.post as any).mockResolvedValue({ Result: true, Data: mockItem });

    const result = await items.create({ entityId: 'e1', workflowId: 'w1' });

    expect(http.post).toHaveBeenCalledWith('/workflow-item', { entityId: 'e1', workflowId: 'w1' });
    expect(result).toEqual(mockItem);
  });

  it('approve calls POST /workflow-item/{id} with isApprove=1', async () => {
    const http = createMockHttpClient();
    const items = new WorkflowItemsResource(http);
    const mockItem = { Id: 'wi1', Status: 'approved' };
    (http.post as any).mockResolvedValue({ Result: true, Data: mockItem });

    const result = await items.approve('wi1', { note: 'Looks good' });

    expect(http.post).toHaveBeenCalledWith('/workflow-item/wi1', { note: 'Looks good', isApprove: 1 });
    expect(result).toEqual(mockItem);
  });

  it('approve works without params', async () => {
    const http = createMockHttpClient();
    const items = new WorkflowItemsResource(http);
    (http.post as any).mockResolvedValue({ Result: true, Data: { Id: 'wi1' } });

    await items.approve('wi1');

    expect(http.post).toHaveBeenCalledWith('/workflow-item/wi1', { isApprove: 1 });
  });

  it('reject calls POST /workflow-item/{id} with isApprove=0', async () => {
    const http = createMockHttpClient();
    const items = new WorkflowItemsResource(http);
    const mockItem = { Id: 'wi1', Status: 'rejected' };
    (http.post as any).mockResolvedValue({ Result: true, Data: mockItem });

    const result = await items.reject('wi1', { note: 'Needs work' });

    expect(http.post).toHaveBeenCalledWith('/workflow-item/wi1', { note: 'Needs work', isApprove: 0 });
    expect(result).toEqual(mockItem);
  });

  it('delete calls DELETE /workflow-item/{id}', async () => {
    const http = createMockHttpClient();
    const items = new WorkflowItemsResource(http);
    (http.delete as any).mockResolvedValue({ Result: true });

    const result = await items.delete('wi1');

    expect(http.delete).toHaveBeenCalledWith('/workflow-item/wi1');
    expect(result).toBeUndefined();
  });
});

// WorkflowItemController.php:167-182 answers response(['Total', 'Items']), to which response() adds
// Result; WorkflowItemMapper.php:14-33 maps each item, with MessageId for a message item.
function item(n: number) {
  return {
    Id: `0wi${String(n).padStart(12, '0')}`,
    CreatedBy: '00A000000000001',
    Status: 'pending',
    StepId: '0ws000000000001',
    WorkflowId: '0wf000000000001',
    MessageId: `005${String(n).padStart(12, '0')}`,
  };
}

describe('workflowItems.list at the fetch boundary', () => {
  it('sends _page and _count, which the API reads', async () => {
    const body = { Result: true, Total: 5, Items: [item(3), item(4)] };
    const api = createFakeApi([body]);

    const result = await api.client.approvals.workflowItems.list({
      workflowId: '0wf000000000001',
      _page: 1,
      _count: 2,
    });

    expect(api.requests[0]).toMatchObject({
      method: 'GET',
      url: 'https://api.oktopost.com/v2/workflow-item?workflowId=0wf000000000001&_page=1&_count=2',
    });
    expect(result).toEqual({ Total: 5, Items: [item(3), item(4)] });
  });

  it('rejects page and count, which the API never reads (WorkflowItemController.php:142-143)', () => {
    // @ts-expect-error - the API reads _page
    const page: WorkflowItemListParams = { page: 1 };
    // @ts-expect-error - the API reads _count
    const count: WorkflowItemListParams = { count: 100 };

    void [page, count];
  });
});

describe('workflowItems.approve at the fetch boundary', () => {
  it('resolves to undefined when the API answers an approval with no item', async () => {
    // Completing a post item: processSingleItem returns null and loadItemByEntityId finds no row,
    // because ItemQuery.php:470 keys the post's row by its MessageId, so putAction ends in
    // success() (WorkflowItemController.php:304-312).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.approvals.workflowItems.approve('004000000000001');

    expect(api.requests[0]).toMatchObject({
      method: 'POST',
      url: 'https://api.oktopost.com/v2/workflow-item/004000000000001',
      body: 'isApprove=1',
    });
    expect(result).toBeUndefined();
    expectTypeOf(result).toEqualTypeOf<WorkflowItem | undefined>();
  });

  it('resolves to the item the API maps, with the one id it names', async () => {
    // WorkflowItemController.php:314 with WorkflowItemMapper.php:14-33: a post item carries PostId
    // and no MessageId, without the history fields.
    const approved = {
      Id: '0wi000000000001',
      CreatedBy: '00A000000000001',
      Status: 'pending',
      StepId: '0ws000000000002',
      WorkflowId: '0wf000000000001',
      PostId: '004000000000001',
    };
    const api = createFakeApi([{ Result: true, Data: approved }]);

    const result = await api.client.approvals.workflowItems.approve('004000000000001');

    expect(result).toEqual(approved);
  });
});

describe('workflowItems.reject at the fetch boundary', () => {
  it('resolves to undefined when the API answers a rejection with no item', async () => {
    // Rejecting a post item back to a step the user does not approve: rejectItems keeps only
    // items on a step the user approves (Reject.php:132-142), so processSingleItem returns null
    // (:183-217), loadItemByEntityId misses the post's row (ItemQuery.php:470) and putAction ends
    // in success() (WorkflowItemController.php:304-312).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.approvals.workflowItems.reject('004000000000001', {
      note: 'Needs work',
    });

    expect(api.requests[0]).toMatchObject({
      method: 'POST',
      url: 'https://api.oktopost.com/v2/workflow-item/004000000000001',
      body: 'note=Needs+work&isApprove=0',
    });
    expect(result).toBeUndefined();
    expectTypeOf(result).toEqualTypeOf<WorkflowItem | undefined>();
  });
});

describe('WorkflowItem', () => {
  it('names a post, a message or a story by exactly one id (WorkflowItemMapper.php:22-33)', () => {
    const base = {
      Id: '0wi000000000001',
      CreatedBy: '00A000000000001',
      Status: 'pending',
      StepId: '0ws000000000001',
      WorkflowId: '0wf000000000001',
    };
    const post: WorkflowItem = { ...base, PostId: '004000000000001' };
    const story: WorkflowItem = { ...base, StoryId: '0st000000000001' };
    // @ts-expect-error - the mapper sends only PostId for a post item
    const both: WorkflowItem = { ...base, PostId: '004000000000001', MessageId: '005000000000001' };

    void [post, story, both];
  });

  it('carries the last approver and the history only from list (WorkflowItemMapper.php:35-65)', () => {
    // WorkflowItemController.php:88-111,169: History by step id, each action ApprovalHistory
    // (ApprovalHistory.php:24-27). HistoryPath.php:38-55 cuts it at the last add or remove, so only
    // approvals and rejections remain.
    const row: WorkflowItem = {
      Id: '0wi000000000001',
      CreatedBy: '00A000000000001',
      Status: 'approved',
      StepId: '0ws000000000001',
      WorkflowId: '0wf000000000001',
      MessageId: '005000000000001',
      ApprovedBy: '00A000000000002',
      History: {
        '0ws000000000001': [
          {
            UserId: '00A000000000001',
            Date: '2026-12-01 10:00:00',
            StepId: '0ws000000000001',
            State: 'item-rejected',
          },
          {
            UserId: '00A000000000002',
            Date: '2026-12-01 11:00:00',
            StepId: '0ws000000000001',
            State: 'item-approved',
          },
        ],
      },
    };

    // @ts-expect-error - the cut leaves no add or remove in the history
    const added: WorkflowApprovalAction['State'] = 'item-added';

    void [row, added];
  });
});
