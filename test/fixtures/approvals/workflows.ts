import { id } from '../../helpers/id.js';

export const WORKFLOW = 'cwf000000000001';

export function workflowStep(index: number) {
  return {
    Id: id('cws', index),
    Created: '2026-11-01 09:00:00',
    WorkflowId: WORKFLOW,
    Name: index === 1 ? 'Legal' : 'Brand',
    MustBeApprovedByEveryone: index !== 1,
    Approvers: [
      {
        Id: id('00A', index + 1),
        Created: '2026-11-01 09:00:00',
        Name: index === 1 ? 'Ann Lee' : 'Bo Chen',
        Email: index === 1 ? 'ann@example.com' : 'bo@example.com',
      },
    ],
  };
}

// A workflow without Steps, which come only with withSteps.
export const workflow = {
  Id: WORKFLOW,
  Created: '2026-11-01 09:00:00',
  Name: 'Compliance',
  Status: 'active',
};

// A workflow item, which names its post, message or story by one id.
export function workflowItem(index: number, entity: { PostId: string } | { MessageId: string }) {
  return {
    Id: id('cwi', index),
    CreatedBy: '00A000000000001',
    Status: 'pending',
    StepId: workflowStep(1).Id,
    WorkflowId: WORKFLOW,
    ...entity,
  };
}
