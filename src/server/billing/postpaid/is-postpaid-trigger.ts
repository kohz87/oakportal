import { POSTPAID_TRIGGERS, type PostpaidTrigger } from "../billing-constants";

export function isPostpaidTrigger(value: unknown): value is PostpaidTrigger {
  return typeof value === "string" && (POSTPAID_TRIGGERS as readonly string[]).includes(value);
}
