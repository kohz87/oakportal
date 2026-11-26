import type { McpToolHandler } from "../mcp-tool-types";
import { addIntakeNoteTool } from "./add-intake-note";
import { addTaskCommentTool } from "./add-task-comment";
import { createTaskProposalTool } from "./create-task-proposal";
import { getCompanyTool } from "./get-company";
import { getTaskTool } from "./get-task";
import { listClientServicesTool } from "./list-client-services";
import { listContactsTool } from "./list-contacts";
import { listDeadlinesTool } from "./list-deadlines";
import { listDocumentsTool } from "./list-documents";
import { listIntakeItemsTool } from "./list-intake-items";
import { listTasksTool } from "./list-tasks";
import { logCommunicationProposalTool } from "./log-communication-proposal";
import { postTaskReportTool } from "./post-task-report";
import { requestDocumentsProposalTool } from "./request-documents-proposal";
import { searchCompaniesTool } from "./search-companies";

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
];
