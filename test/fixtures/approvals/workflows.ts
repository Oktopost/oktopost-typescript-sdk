// Workflow, step and item ids carry the AppIds prefixes cwf, cws and cwi
// (application/src/App/DAO/Utils/AppIds.php:57-59).
export const WORKFLOW = 'cwf000000000001';

// WorkflowStepsMapper::map (api/lib/Mappers/WorkflowStepsMapper.php:13-21,40-50).
export function workflowStep(index: number) {
  return {
    Id: `cws${String(index).padStart(12, '0')}`,
    Created: '2026-11-01 09:00:00',
    WorkflowId: WORKFLOW,
    Name: index === 1 ? 'Legal' : 'Brand',
    MustBeApprovedByEveryone: index !== 1,
    Approvers: [
      {
        Id: `00A${String(index + 1).padStart(12, '0')}`,
        Created: '2026-11-01 09:00:00',
        Name: index === 1 ? 'Ann Lee' : 'Bo Chen',
        Email: index === 1 ? 'ann@example.com' : 'bo@example.com',
      },
    ],
  };
}

// WorkflowMapper::map (api/lib/Mappers/WorkflowMapper.php:11-26) without Steps.
export const workflow = {
  Id: WORKFLOW,
  Created: '2026-11-01 09:00:00',
  Name: 'Compliance',
  Status: 'active',
};

// WorkflowItemMapper::map (api/lib/Mappers/WorkflowItemMapper.php:12-33): the item names its post,
// message or story by one id, without the history fields.
export function workflowItem(index: number, entity: { PostId: string } | { MessageId: string }) {
  return {
    Id: `cwi${String(index).padStart(12, '0')}`,
    CreatedBy: '00A000000000001',
    Status: 'pending',
    StepId: workflowStep(1).Id,
    WorkflowId: WORKFLOW,
    ...entity,
  };
}
