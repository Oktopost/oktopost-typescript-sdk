import { describe, it, expect } from 'vitest';
import { WorkflowItemsResource } from '../../../../src/resources/approvals/workflow-items.js';
import { createMockHttpClient } from '../../../helpers/mock-http-client.js';
import { createFakeApi } from '../../../helpers/fake-api.js';
import type { WorkflowItemListParams } from '../../../../src/types/approvals.js';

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
    expect(result.Result).toBe(true);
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
    expect(result).toEqual(body);
  });

  it('rejects page and count, which the API never reads (WorkflowItemController.php:142-143)', () => {
    // @ts-expect-error - the API reads _page
    const page: WorkflowItemListParams = { page: 1 };
    // @ts-expect-error - the API reads _count
    const count: WorkflowItemListParams = { count: 100 };

    void [page, count];
  });
});
