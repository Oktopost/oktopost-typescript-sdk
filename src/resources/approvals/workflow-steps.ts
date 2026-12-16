import { BaseResource } from '../base-resource.js';
import type { CallOptions } from '../../http/base-client.js';
import { path } from '../../http/path.js';
import type { WorkflowStep, WorkflowStepListParams } from '../../types/approvals.js';

export class WorkflowStepsResource extends BaseResource {
  async get(id: string, options?: CallOptions): Promise<WorkflowStep> {
    return this.fields<WorkflowStep>(
      'GET',
      path`/workflow-step/${id}`,
      ['Id', 'Created', 'WorkflowId', 'Name', 'MustBeApprovedByEveryone', 'Approvers'],
      undefined,
      options,
    );
  }

  async list(params?: WorkflowStepListParams, options?: CallOptions): Promise<WorkflowStep[]> {
    return this.field<{ Items: WorkflowStep[] }>(
      'GET',
      path`/workflow-step`,
      'Items',
      { query: params },
      options,
    );
  }
}
