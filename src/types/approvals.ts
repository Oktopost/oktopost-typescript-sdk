import type { Page } from './common.js';

export interface WorkflowApprover {
  Id: string;
  Created: string;
  Name: string;
  Email: string;
}

export interface WorkflowStep {
  Id: string;
  Created: string;
  WorkflowId: string;
  Name: string;
  MustBeApprovedByEveryone: boolean;
  Approvers: WorkflowApprover[];
}

export interface Workflow {
  Id: string;
  Created: string;
  Name: string;
  Status: 'active' | 'inactive';
  Steps?: WorkflowStep[];
}

export interface WorkflowDetail extends Omit<Workflow, 'Status'> {
  /** `deleted` for a workflow that `list()` leaves out. */
  Status: 'active' | 'inactive' | 'deleted';
}

export interface WorkflowListParams {
  withSteps?: 0 | 1;
}

export interface WorkflowGetParams {
  withSteps?: 0 | 1;
}

export interface WorkflowStepListParams {
  workflowId?: string;
}

/** One approval or rejection in an item's history. */
export interface WorkflowApprovalAction {
  UserId: string;
  Date: string;
  StepId: string;
  State: 'item-approved' | 'item-rejected';
}

/** An item in a workflow: a post, a message or a story, named by exactly one of the three ids. */
export type WorkflowItem = {
  Id: string;
  CreatedBy: string;
  Status: string;
  StepId: string;
  WorkflowId: string;
  /** Only from `list()`, when the last action on the item was an approval. */
  ApprovedBy?: string;
  /** Only from `list()`, when the last action on the item was a rejection. */
  RejectedBy?: string;
  /** Only from `list()` with `withHistory: 1`, and only when the item has a history: by step id. */
  History?: Record<string, WorkflowApprovalAction[]>;
} & (
  | { PostId: string; MessageId?: never; StoryId?: never }
  | { MessageId: string; PostId?: never; StoryId?: never }
  | { StoryId: string; PostId?: never; MessageId?: never }
);

export interface WorkflowItemAuthor {
  Id: string;
  Created: string;
  Name: string;
  Email: string;
}

export interface WorkflowItemListParams {
  /** Zero-based. The API ignores it for an account that has no workflows. */
  _page?: number;
  /** 1 to 1000; the API defaults to 20. */
  _count?: number;
  stepId?: string;
  workflowId?: string;
  withHistory?: 0 | 1;
  withAuthors?: 0 | 1;
  withSteps?: 0 | 1;
}

export interface WorkflowItemListResponse extends Page<WorkflowItem> {
  Authors?: Record<string, WorkflowItemAuthor>;
  Steps?: Record<string, WorkflowStep>;
}

export interface CreateWorkflowItemParams {
  entityId: string;
  workflowId: string;
}

export interface ApproveRejectParams {
  note?: string;
  stepId?: string;
}

export interface WorkflowNoteAuthor {
  Id: string;
  Name: string;
  Email: string;
  LastLogin: string;
}

export interface WorkflowItemNote {
  Id: string;
  Created: string;
  Modified: string;
  AccountId: string;
  UserId: string;
  Status: string;
  EntityId: string;
  Text: string;
  AdditionalData: unknown | null;
}

export interface WorkflowItemNoteListResponse {
  /** The notes' authors by user id; `{}` when there are no notes. */
  Authors: Record<string, WorkflowNoteAuthor>;
  Notes: WorkflowItemNote[];
}
