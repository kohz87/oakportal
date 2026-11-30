import type { McpToolHandler } from "../mcp-tool-types";
import { addIntakeNoteTool } from "./add-intake-note";
import { addTaskCommentTool } from "./add-task-comment";
import { assignTaskProposalTool } from "./assign-task-proposal";
import { companyOfficerProposalTool } from "./company-officer-proposal";
import { createTaskProposalTool } from "./create-task-proposal";
import { getCompanyTool } from "./get-company";
import { getDeadlineTool } from "./get-deadline";
import { getDocumentTool } from "./get-document";
import { getEnvelopeTool } from "./get-envelope";
import { getTaskTool } from "./get-task";
import { listClientServicesTool } from "./list-client-services";
import { listBillingOccurrencesTool } from "./list-billing-occurrences";
import { listContactsTool } from "./list-contacts";
import { listDeadlinesTool } from "./list-deadlines";
import { listDocumentsTool } from "./list-documents";
import { listEnvelopesTool } from "./list-envelopes";
import { listFormResponsesTool } from "./list-form-responses";
import { listFormsTool } from "./list-forms";
import { listIntakeItemsTool } from "./list-intake-items";
import { listTasksTool } from "./list-tasks";
import { logCommunicationProposalTool } from "./log-communication-proposal";
import { markDeadlineFiledProposalTool } from "./mark-deadline-filed-proposal";
import { mergeContactsProposalTool } from "./merge-contacts-proposal";
import { postScoreReplyTool } from "./post-score-reply";
import { postTaskReportTool } from "./post-task-report";
import { requestDocumentsProposalTool } from "./request-documents-proposal";
import { searchCompaniesTool } from "./search-companies";
import { taskStatusProposalTool } from "./task-status-proposal";
import { sendClientEmailTool } from "./send-client-email";
import { sendDocumentRequestTool } from "./send-document-request";
import { sendRequestReminderTool } from "./send-request-reminder";
import { remindSignersTool } from "./remind-signers";
import { remindFormDraftTool } from "./remind-form-draft";
import { markOccurrencesBilledTool } from "./mark-occurrences-billed";
import { enterQuantityProposalTool } from "./enter-quantity-proposal";
import { deferOccurrenceProposalTool } from "./defer-occurrence-proposal";
import { reopenOccurrenceProposalTool } from "./reopen-occurrence-proposal";
import { waiveOccurrenceProposalTool } from "./waive-occurrence-proposal";
import { deleteRecordProposalTool } from "./delete-record-proposal";
import { inviteMemberProposalTool } from "./invite-member-proposal";
import { changeMemberRoleProposalTool } from "./change-member-role-proposal";
import { suspendMemberProposalTool } from "./suspend-member-proposal";
import { reactivateMemberProposalTool } from "./reactivate-member-proposal";
import { workspaceSettingProposalTool } from "./workspace-setting-proposal";
import { startBackupProposalTool } from "./start-backup-proposal";
import { listServiceCatalogueTool } from "./list-service-catalogue";
import { listTemplatesTool } from "./list-templates";
import { createCompanyProposalTool } from "./create-company-proposal";
import { addServiceProposalTool } from "./add-service-proposal";
import { sendEnvelopeProposalTool } from "./send-envelope-proposal";
import { generateDocumentTool } from "./generate-document";
import { prepareEnvelopeTool } from "./prepare-envelope";

// Every tool the MCP server knows. Each one must have a catalogue entry (checked by the integration test).
export const MCP_TOOL_HANDLERS: readonly McpToolHandler[] = [
  searchCompaniesTool,
  getCompanyTool,
  listDeadlinesTool,
  listTasksTool,
  getTaskTool,
  createTaskProposalTool,
  logCommunicationProposalTool,
  listDocumentsTool,
  getDocumentTool,
  requestDocumentsProposalTool,
  addTaskCommentTool,
  postTaskReportTool,
  addIntakeNoteTool,
  postScoreReplyTool,
  listContactsTool,
  listClientServicesTool,
  listIntakeItemsTool,
  listEnvelopesTool,
  getEnvelopeTool,
  listFormsTool,
  listFormResponsesTool,
  listBillingOccurrencesTool,
  getDeadlineTool,
  taskStatusProposalTool,
  assignTaskProposalTool,
  markDeadlineFiledProposalTool,
  companyOfficerProposalTool,
  mergeContactsProposalTool,
  sendClientEmailTool,
  sendDocumentRequestTool,
  sendRequestReminderTool,
  remindSignersTool,
  remindFormDraftTool,
  markOccurrencesBilledTool,
  enterQuantityProposalTool,
  deferOccurrenceProposalTool,
  reopenOccurrenceProposalTool,
  waiveOccurrenceProposalTool,
  deleteRecordProposalTool,
  inviteMemberProposalTool,
  changeMemberRoleProposalTool,
  suspendMemberProposalTool,
  reactivateMemberProposalTool,
  workspaceSettingProposalTool,
  startBackupProposalTool,
  listServiceCatalogueTool,
  listTemplatesTool,
  createCompanyProposalTool,
  addServiceProposalTool,
  sendEnvelopeProposalTool,
  generateDocumentTool,
  prepareEnvelopeTool,
];
