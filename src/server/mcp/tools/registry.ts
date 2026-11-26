import type { McpToolHandler } from "../mcp-tool-types";
import { addIntakeNoteTool } from "./add-intake-note";
import { addTaskCommentTool } from "./add-task-comment";
import { assignTaskProposalTool } from "./assign-task-proposal";
import { companyOfficerProposalTool } from "./company-officer-proposal";
import { createTaskProposalTool } from "./create-task-proposal";
import { getCompanyTool } from "./get-company";
import { getDeadlineTool } from "./get-deadline";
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
import { postTaskReportTool } from "./post-task-report";
import { requestDocumentsProposalTool } from "./request-documents-proposal";
import { searchCompaniesTool } from "./search-companies";
import { taskStatusProposalTool } from "./task-status-proposal";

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
  requestDocumentsProposalTool,
  addTaskCommentTool,
  postTaskReportTool,
  addIntakeNoteTool,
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
];
