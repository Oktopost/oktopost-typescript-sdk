import { describe, it, expect } from 'vitest';
import { createFakeApi } from '../../../helpers/fake-api.js';
import { WORKFLOW, workflowStep } from '../../../fixtures/approvals/workflows.js';

const API = 'https://api.oktopost.com/v2';

describe('approvals.workflowSteps', () => {
  it('get reads the step and resolves to its fields without Result', async () => {
    // WorkflowStepController::getAction answers response(WorkflowStepsMapper::map()) at the top
    // level (WorkflowStepController.php:43-63).
    const step = workflowStep(2);
    const api = createFakeApi([{ Result: true, ...step }]);

    const result = await api.client.approvals.workflowSteps.get(step.Id);

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow-step/${step.Id}`, body: undefined },
    ]);
    expect(result).toStrictEqual(step);
  });

  it('list sends the workflowId and resolves to the Items', async () => {
    // WorkflowStepController.php:20-32 answers the workflow's steps as Items.
    const steps = [workflowStep(1), workflowStep(2)];
    const api = createFakeApi([{ Result: true, Items: steps }]);

    const result = await api.client.approvals.workflowSteps.list({ workflowId: WORKFLOW });

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow-step?workflowId=${WORKFLOW}`, body: undefined },
    ]);
    expect(result).toStrictEqual(steps);
  });

  it('list without a workflow sends no query and resolves to the account steps', async () => {
    // WorkflowStepController.php:34-38 answers every step of the account, unsorted.
    const steps = [workflowStep(2), workflowStep(1)];
    const api = createFakeApi([{ Result: true, Items: steps }]);

    const result = await api.client.approvals.workflowSteps.list();

    expect(api.requests).toMatchObject([
      { method: 'GET', url: `${API}/workflow-step`, body: undefined },
    ]);
    expect(result).toStrictEqual(steps);
  });
});
