import { cleanupAuthJob } from "./jobs/cleanup-auth";
import { deadlinesReconcileJob } from "./jobs/deadlines-reconcile";
import { documentRequestRemindersJob } from "./jobs/document-request-reminders";
import { esigningExpiryJob } from "./jobs/esigning-expiry";
import { esigningRemindersJob } from "./jobs/esigning-reminders";
import { getJob, registerJob } from "./registry";

// Registers the built-in jobs. Safe to call more than once.
export function registerCoreJobs(): void {
  if (!getJob("cleanup-auth")) registerJob("cleanup-auth", "17 3 * * *", cleanupAuthJob);
  // 09:15 Singapore time (TZ is Asia/Singapore): reminders for open document requests.
  if (!getJob("document-request-reminders")) registerJob("document-request-reminders", "15 9 * * *", documentRequestRemindersJob);
  // 10:00 Singapore time: signing reminders that are due on open envelopes.
  if (!getJob("esigning-reminders")) registerJob("esigning-reminders", "0 10 * * *", esigningRemindersJob);
  // Every 30 minutes: expire overdue envelopes and retry failed completions.
  if (!getJob("esigning-expiry")) registerJob("esigning-expiry", "*/30 * * * *", esigningExpiryJob);
  if (!getJob("deadlines-reconcile")) registerJob("deadlines-reconcile", "37 3 * * *", deadlinesReconcileJob);
}
