import { BaseResource } from '../base-resource.js';
import { path } from '../../http/path.js';
import type { WorkflowStep, WorkflowStepListParams } from '../../types/approvals.js';

export class WorkflowStepsResource extends BaseResource {
  async get(id: string): Promise<WorkflowStep> {
    return this.body<WorkflowStep>('GET', path`/workflow-step/${id}`);
  }

  async list(params?: WorkflowStepListParams): Promise<WorkflowStep[]> {
    return this.field<{ Items: WorkflowStep[] }>('GET', path`/workflow-step`, 'Items', {
      query: params,
    });
  }
}
