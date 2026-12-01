// Field keys of the agent write proposals (task status and owner, deadline filing, officer changes, contact merges).
// None of them starts with "company." or "contact.", so an item needs no linked record to be applied.
export const TASK_STATUS_KEY = "task.status";
export const TASK_OWNER_KEY = "task.owner";
// The reason an agent gives for failing a task. It is applied to the task, so it is its own field the approver sees and decides.
export const TASK_FAILURE_REASON_KEY = "task.failureReason";
// The reason an agent gives for cancelling a task. It is written to the task's history, so it is its own field the approver sees and decides.
export const TASK_CANCEL_REASON_KEY = "task.cancelReason";
export const DEADLINE_STATUS_KEY = "deadline.status";
export const DEADLINE_PROOF_KEY = "deadline.proofNote";
export const OFFICER_ROLE_KEY = "officer.role";
export const OFFICER_CESSATION_KEY = "officer.cessationDate";
export const MERGE_CONTACTS_KEY = "merge.contacts";
