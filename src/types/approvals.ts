import type { Flag, Page } from './common.js';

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
  /** Only with `withSteps: 1`, in the order an item goes through them. */
  Steps?: WorkflowStep[];
}

export interface WorkflowDetail extends Omit<Workflow, 'Status'> {
  /** `deleted` for a workflow that `list()` leaves out. */
  Status: 'active' | 'inactive' | 'deleted';
}

export interface WorkflowListParams {
  withSteps?: Flag | undefined;
}

export interface WorkflowGetParams {
  withSteps?: Flag | undefined;
}

export interface WorkflowStepListParams {
  workflowId?: string | undefined;
}

/** One approval or rejection in an item's history. */
export interface WorkflowApprovalAction {
  UserId: string;
  Date: string;
  StepId: string;
  State: 'item-approved' | 'item-rejected';
}

/**
 * An item in a workflow: a post, a message or a story, named by exactly one of the three ids. On an
 * account without workflows `Status` is `null`, and `Id`, `StepId` and `WorkflowId` are `''`.
 */
export type WorkflowItem = {
  /**
   * The item's own id. `approve()`, `reject()`, `delete()` and the notes do not take it: they take
   * `PostId`, `MessageId` or `StoryId`.
   */
  Id: string;
  CreatedBy: string;
  /** `pending`, `approved`, `rejected` or `expired`. */
  Status: string | null;
  StepId: string;
  WorkflowId: string;
  /**
   * Only from `list()`, when the last action on the item was an approval. On a post, `ApprovedBy`,
   * `RejectedBy` and `History` are those of the post's message.
   */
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
  Name: string;
  Email: string;
  LastLogin: string;
}

export interface WorkflowItemListParams {
  /** Zero-based. Leave it out for an account that has no workflows. */
  _page?: number | undefined;
  /** 1 to 1000; the API defaults to 20. */
  _count?: number | undefined;
  stepId?: string | undefined;
  workflowId?: string | undefined;
  withHistory?: Flag | undefined;
  withAuthors?: Flag | undefined;
  withSteps?: Flag | undefined;
}

export interface WorkflowItemListResponse extends Page<WorkflowItem> {
  /** By user id. Only with `withAuthors`, and not on a page without items. */
  Authors?: Record<string, WorkflowItemAuthor>;
  /** By step id. Only with `withSteps`, and not on a page without items. */
  Steps?: Record<string, WorkflowStep>;
}

export interface CreateWorkflowItemParams {
  /**
   * The id of a post or a message. A story enters a workflow with `workflowId` of
   * `advocacy.stories.create()`.
   */
  entityId: string;
  workflowId: string;
}

export interface ApproveRejectParams {
  /** Up to 999 bytes. */
  note?: string | undefined;
  /**
   * Only for `reject()`: rejects the item only while it is on this step, and does nothing once it
   * moved on. `approve()` ignores it.
   */
  stepId?: string | undefined;
}

export type WorkflowNoteAuthor = WorkflowItemAuthor;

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
