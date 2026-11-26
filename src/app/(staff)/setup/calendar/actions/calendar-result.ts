import type { ActionResult, ActionState } from "../../../_shared/action-result";

// What the calendar actions that report back return: id is set when a calendar is created, message is a short result line.
export type CalendarResult = ActionResult<{ id?: string; message?: string }>;
export type CalendarState = ActionState<{ id?: string; message?: string }>;
