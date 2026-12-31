import { acraSyncJob } from "./jobs/acra-sync";
import { automationsRunJob } from "./jobs/automations-run";
import { billingReconcileJob } from "./jobs/billing-reconcile";
import { binPurgeJob } from "./jobs/bin-purge";
import { cleanupAuthJob } from "./jobs/cleanup-auth";
import { deadlinesReconcileJob } from "./jobs/deadlines-reconcile";
import { documentRequestRemindersJob } from "./jobs/document-request-reminders";
import { esigningExpiryJob } from "./jobs/esigning-expiry";
import { esigningRemindersJob } from "./jobs/esigning-reminders";
import { firmCalendarSyncJob } from "./jobs/firm-calendar-sync";
import { formsCleanupJob } from "./jobs/forms-cleanup";
import { screeningRunsJob } from "./jobs/screening-runs";
import { sharepointFilingJob } from "./jobs/sharepoint-filing";
import { mailboxSyncJob } from "./jobs/mailbox-sync";
import { taskStagesAdvanceJob } from "./jobs/task-stages-advance";
import { workspaceBackupsJob } from "./jobs/workspace-backups";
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
  // 03:23 Singapore time: generates billing occurrences and refreshes the coverage issues.
  if (!getJob("billing-reconcile")) registerJob("billing-reconcile", "23 3 * * *", billingReconcileJob);
  // 03:47 Singapore time: purges expired form drafts and orphan form uploads.
  if (!getJob("forms-cleanup")) registerJob("forms-cleanup", "47 3 * * *", formsCleanupJob);
  // 04:40 Singapore time (off peak): re-imports the ACRA records of every workspace that has synced before (the first sync is Sync now) when data.gov.sg has a newer copy.
  // It can overlap the 15-minute backup job, which is harmless: backups leave out the ACRA records.
  if (!getJob("acra-sync")) registerJob("acra-sync", "40 4 * * *", acraSyncJob);
  // 04:27 Singapore time: removes bin records deleted more than 30 days ago.
  if (!getJob("bin-purge")) registerJob("bin-purge", "27 4 * * *", binPurgeJob);
  // Hourly at :11: completes due Wait until a date stages and answered Form and Document request stages.
  if (!getJob("task-stages-advance")) registerJob("task-stages-advance", "11 * * * *", taskStagesAdvanceJob);
  // Every 15 minutes: runs any workspace backup schedule that is due.
  if (!getJob("workspace-backups")) registerJob("workspace-backups", "*/15 * * * *", workspaceBackupsJob);
  // Every two minutes: files signed copies queued by completed envelopes into SharePoint.
  if (!getJob("sharepoint-filing")) registerJob("sharepoint-filing", "*/2 * * * *", sharepointFilingJob);
  // Every 15 minutes: reads the shared mailbox (Inbox and Sent Items) into Communication, where the Microsoft 365 connector has Read email on.
  if (!getJob("mailbox-sync")) registerJob("mailbox-sync", "*/15 * * * *", mailboxSyncJob);
  // Every 30 minutes: puts open deadlines and task due dates on the firm calendar of workspaces that switched it on.
  if (!getJob("firm-calendar-sync")) registerJob("firm-calendar-sync", "*/30 * * * *", firmCalendarSyncJob);
  // Every minute: Sentroweb checks that wait, and those whose worker is gone.
  if (!getJob("screening-runs")) registerJob("screening-runs", "* * * * *", screeningRunsJob);
  // Every minute: matches automation events to their runs and runs the due steps.
  if (!getJob("automations-run")) registerJob("automations-run", "* * * * *", automationsRunJob);
}
