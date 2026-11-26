import { STATUS_CHANGES, type StatusChange } from "./task-status-changes";

export function isStatusChange(value: string): value is StatusChange {
  return (Object.keys(STATUS_CHANGES) as string[]).includes(value);
}
