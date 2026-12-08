import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { WORKFLOW, workflow, workflowStep } from '../../../fixtures/approvals/workflows.js';

const API = 'https://api.oktopost.com/v2';

describe('approvals.workflows', () => {
  it('get reads the workflow and resolves to its fields without Result', async () => {
    // WorkflowController::getAction answers response(WorkflowMapper::map()) at the top level
    // (WorkflowController.php:28-44).
    const api = createFakeApi([{ Result: true, ...workflow }]);

    const result = await api.client.approvals.workflows.get(WORKFLOW);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow/${WORKFLOW}`, body: undefined },
    ]);
    expect(result).toStrictEqual(workflow);
  });

  it('get sends withSteps and resolves with the steps', async () => {
    // WorkflowController.php:30 reads withSteps with getBoolean; WorkflowMapper.php:20-23 adds Steps.
    const steps = [workflowStep(1), workflowStep(2)];
    const api = createFakeApi([{ Result: true, ...workflow, Steps: steps }]);

    const result = await api.client.approvals.workflows.get(WORKFLOW, { withSteps: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow/${WORKFLOW}?withSteps=1`, body: undefined },
    ]);
    expect(result).toStrictEqual({ ...workflow, Steps: steps });
  });

  it('list sends withSteps and resolves to the Items', async () => {
    // WorkflowController::indexAction answers ['Items' => WorkflowMapper::mapAll()]
    // (WorkflowController.php:18-26, WorkflowMapper.php:33-43).
    const items = [
      { ...workflow, Steps: [workflowStep(1), workflowStep(2)] },
      {
        Id: 'cwf000000000002',
        Created: '2026-11-02 09:00:00',
        Name: 'Paused',
        Status: 'inactive',
        Steps: [],
      },
    ];
    const api = createFakeApi([{ Result: true, Items: items }]);

    const result = await api.client.approvals.workflows.list({ withSteps: 1 });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow?withSteps=1`, body: undefined },
    ]);
    expect(result).toStrictEqual(items);
  });
});
