// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
import { expectTypeOf } from 'vitest';
import type { Oktopost, Workflow, WorkflowDetail, WorkflowItem } from '../../src/index.js';

// Get returns a deleted workflow too; the list leaves it out
{
  type Workflows = Oktopost['approvals']['workflows'];
  const deleted: WorkflowDetail = {
    Id: 'cwf000000000001',
    Created: '2026-11-01 09:00:00',
    Name: 'Compliance',
    Status: 'deleted',
  };

  expectTypeOf<Workflows['get']>().returns.resolves.toEqualTypeOf<WorkflowDetail>();
  expectTypeOf<Workflows['list']>().returns.resolves.toEqualTypeOf<Workflow[]>();
  expectTypeOf<Workflow['Status']>().toEqualTypeOf<'active' | 'inactive'>();

  void deleted;
}

// On an account without workflows an item has no status and empty ids
{
  const withoutWorkflows: WorkflowItem = {
    Id: '',
    CreatedBy: '00A000000000001',
    Status: null,
    StepId: '',
    WorkflowId: '',
    PostId: '004000000000001',
  };

  void withoutWorkflows;
}
