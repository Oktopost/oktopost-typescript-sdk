import { describe, it, expect, expectTypeOf } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { id } from '../../../helpers/id.js';
import { WORKFLOW, workflowItem, workflowStep } from '../../../fixtures/approvals/workflows.js';
import type {
  WorkflowApprovalAction,
  WorkflowItem,
  WorkflowItemAuthor,
  WorkflowItemListParams,
} from '../../../../src/types/approvals.js';

const API = 'https://api.oktopost.com/v2';

describe('workflowItems.create at the fetch boundary', () => {
  it.each([
    ['a message', '005000000000001', { MessageId: '005000000000001' }],
    ['a post', '004000000000001', { PostId: '004000000000001' }],
  ] as const)(
    'posts the entity and the workflow and resolves to the Data for %s',
    async (_entity, entityId, named) => {
      // WorkflowItemController::postAction reads entityId and workflowId, adds a post by its id
      // prefix and anything else as a message, and answers json('Data', WorkflowItemMapper::map())
      // (WorkflowItemController.php:185-219).
      const created = workflowItem(1, named);
      const api = createFakeApi([{ Result: true, Data: created }]);

      const result = await api.client.approvals.workflowItems.create({
        entityId,
        workflowId: WORKFLOW,
      });

      expect(api.requests).toMatchObject([
        {
          method: 'POST',
          url: `${API}/workflow-item`,
          body: `entityId=${entityId}&workflowId=${WORKFLOW}`,
        },
      ]);
      expect(result).toStrictEqual(created);
    },
  );
});

// WorkflowItemController.php:167-182 answers response(['Total', 'Items']), to which response() adds
// Result; WorkflowItemMapper.php:14-33 maps each item, with MessageId for a message item.
function item(n: number) {
  return workflowItem(n, { MessageId: id('005', n) });
}

describe('workflowItems.list at the fetch boundary', () => {
  it('sends _page and _count, which the API reads', async () => {
    const body = { Result: true, Total: 5, Items: [item(3), item(4)] };
    const api = createFakeApi([body]);

    const result = await api.client.approvals.workflowItems.list({
      workflowId: WORKFLOW,
      _page: 1,
      _count: 2,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'GET',
        url: `${API}/workflow-item?workflowId=${WORKFLOW}&_page=1&_count=2`,
        body: undefined,
      },
    ]);
    expect(result).toEqual({ Total: 5, Items: [item(3), item(4)] });
  });

  it('returns the authors and steps it is asked for, by their id', async () => {
    // getAuthors sends User::getMinimumData() (WorkflowItemController.php:111-126, User.php:1132-1142);
    // getSteps maps each step like workflowSteps.list (WorkflowItemController.php:79-86).
    const listed = item(1);
    const author: WorkflowItemAuthor = {
      Id: listed.CreatedBy,
      Name: 'Jane Smith',
      Email: 'jane@example.com',
      LastLogin: '2026-06-01 08:00:00',
    };
    const step = workflowStep(1);
    const sent = {
      Total: 1,
      Items: [listed],
      Authors: { [author.Id]: author },
      Steps: { [step.Id]: step },
    };
    const api = createFakeApi([{ Result: true, ...sent }]);

    const result = await api.client.approvals.workflowItems.list({ withAuthors: 1, withSteps: 1 });

    expect(api.requests[0]?.url).toBe(`${API}/workflow-item?withAuthors=1&withSteps=1`);
    expect(result).toEqual(sent);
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
  it('sends the note and the step with isApprove=1 and resolves to the Data', async () => {
    // WorkflowItemController::putAction reads isApprove, stepId and the note (getNote) and answers
    // json('Data', WorkflowItemMapper::map()) (WorkflowItemController.php:253-315).
    const approved = {
      ...workflowItem(1, { MessageId: '005000000000001' }),
      StepId: workflowStep(2).Id,
    };
    const api = createFakeApi([{ Result: true, Data: approved }]);

    const result = await api.client.approvals.workflowItems.approve('005000000000001', {
      note: 'Looks good',
      stepId: workflowStep(1).Id,
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/workflow-item/005000000000001`,
        body: `note=Looks+good&stepId=${workflowStep(1).Id}&isApprove=1`,
      },
    ]);
    expect(result).toStrictEqual(approved);
  });

  it('resolves to undefined when the API answers an approval with no item', async () => {
    // Completing a post item: processSingleItem returns null and loadItemByEntityId finds no row,
    // because ItemQuery.php:470 keys the post's row by its MessageId, so putAction ends in
    // success() (WorkflowItemController.php:304-312).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.approvals.workflowItems.approve('004000000000001');

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/workflow-item/004000000000001`,
        body: 'isApprove=1',
      },
    ]);
    expect(result).toBeUndefined();
    expectTypeOf(result).toEqualTypeOf<WorkflowItem | undefined>();
  });

  it('resolves to the item the API maps, with the one id it names', async () => {
    // WorkflowItemController.php:314 with WorkflowItemMapper.php:14-33: a post item carries PostId
    // and no MessageId, without the history fields.
    const approved = {
      ...workflowItem(1, { PostId: '004000000000001' }),
      StepId: workflowStep(2).Id,
    };
    const api = createFakeApi([{ Result: true, Data: approved }]);

    const result = await api.client.approvals.workflowItems.approve('004000000000001');

    expect(api.requests).toMatchObject([
      { method: 'POST', url: `${API}/workflow-item/004000000000001`, body: 'isApprove=1' },
    ]);
    expect(result).toStrictEqual(approved);
  });
});

describe('workflowItems.reject at the fetch boundary', () => {
  it('sends isApprove=0 and resolves to the Data', async () => {
    // WorkflowItemController.php:285-289 rejects when isApprove is false; :314 answers the item.
    const rejected = { ...workflowItem(1, { MessageId: '005000000000001' }), Status: 'rejected' };
    const api = createFakeApi([{ Result: true, Data: rejected }]);

    const result = await api.client.approvals.workflowItems.reject('005000000000001', {
      note: 'Needs work',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/workflow-item/005000000000001`,
        body: 'note=Needs+work&isApprove=0',
      },
    ]);
    expect(result).toStrictEqual(rejected);
  });

  it('resolves to undefined when the API answers a rejection with no item', async () => {
    // Rejecting a post item back to a step the user does not approve: rejectItems keeps only
    // items on a step the user approves (Reject.php:132-142), so processSingleItem returns null
    // (:183-217), loadItemByEntityId misses the post's row (ItemQuery.php:470) and putAction ends
    // in success() (WorkflowItemController.php:304-312).
    const api = createFakeApi([{ Result: true }]);

    const result = await api.client.approvals.workflowItems.reject('004000000000001', {
      note: 'Needs work',
    });

    expect(api.requests).toMatchObject([
      {
        method: 'POST',
        url: `${API}/workflow-item/004000000000001`,
        body: 'note=Needs+work&isApprove=0',
      },
    ]);
    expect(result).toBeUndefined();
    expectTypeOf(result).toEqualTypeOf<WorkflowItem | undefined>();
  });
});

describe('WorkflowItem', () => {
  it('names a post, a message or a story by exactly one id (WorkflowItemMapper.php:22-33)', () => {
    const base = {
      Id: 'cwi000000000001',
      CreatedBy: '00A000000000001',
      Status: 'pending',
      StepId: 'cws000000000001',
      WorkflowId: WORKFLOW,
    };
    const post: WorkflowItem = { ...base, PostId: '004000000000001' };
    const story: WorkflowItem = { ...base, StoryId: '0AS000000000001' };
    // @ts-expect-error - the mapper sends only PostId for a post item
    const both: WorkflowItem = { ...base, PostId: '004000000000001', MessageId: '005000000000001' };

    void [post, story, both];
  });

  it('carries the last approver and the history only from list (WorkflowItemMapper.php:35-65)', () => {
    // WorkflowItemController.php:88-111,169: History by step id, each action ApprovalHistory
    // (ApprovalHistory.php:24-27). HistoryPath.php:38-55 cuts it at the last add or remove, so only
    // approvals and rejections remain.
    const row: WorkflowItem = {
      Id: 'cwi000000000001',
      CreatedBy: '00A000000000001',
      Status: 'approved',
      StepId: 'cws000000000001',
      WorkflowId: WORKFLOW,
      MessageId: '005000000000001',
      ApprovedBy: '00A000000000002',
      History: {
        cws000000000001: [
          {
            UserId: '00A000000000001',
            Date: '2026-12-01 10:00:00',
            StepId: 'cws000000000001',
            State: 'item-rejected',
          },
          {
            UserId: '00A000000000002',
            Date: '2026-12-01 11:00:00',
            StepId: 'cws000000000001',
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
