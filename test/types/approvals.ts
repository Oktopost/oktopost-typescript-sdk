// Type-level checks: `npm run typecheck` (`tsc --noEmit` over `test/`) compiles this file and
// vitest does not run it, so each check is a typed fixture, an `expectTypeOf` or an expected
// type error.
import { expectTypeOf } from 'vitest';
import type { Oktopost, Workflow, WorkflowDetail } from '../../src/index.js';

// Get reads a workflow of any status, and deleting one only changes its status; the list keeps the
// active and inactive ones (WorkflowDAO.php:94-142).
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
