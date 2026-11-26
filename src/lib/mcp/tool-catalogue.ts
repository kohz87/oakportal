import type { McpToolDefinition } from "./tool-types";

// The tools Score will get through the MCP server (Phase 8). Names are the contract with Score; do not rename.
export const MCP_TOOL_CATALOGUE: readonly McpToolDefinition[] = [
  {
    name: "search_companies",
    title: "Search companies",
    description: "Find companies by name, UEN or status.",
    kind: "read",
    resource: "companies",
  },
  {
    name: "get_company",
    title: "Get company",
    description: "Read one company: its profile, officers and contacts.",
    kind: "read",
    resource: "companies",
  },
  {
    name: "list_deadlines",
    title: "List deadlines",
    description: "List filing and statutory deadlines for a company or a date range.",
    kind: "read",
    resource: "deadlines",
  },
  {
    name: "list_tasks",
    title: "List tasks",
    description: "List tasks and the stage each one is at.",
    kind: "read",
    resource: "tasks",
  },
  {
    name: "create_task_proposal",
    title: "Propose a task",
    description: "Propose a new task. A person approves it before it is created.",
    kind: "write",
    resource: "tasks",
  },
  {
    name: "log_communication_proposal",
    title: "Propose a logged communication",
    description: "Propose a logged call, email or note on a company. A person approves it.",
    kind: "write",
    resource: "communication",
  },
  {
    name: "list_documents",
    title: "List documents",
    description: "List vault documents and their status for a company.",
    kind: "read",
    resource: "vault",
  },
  {
    name: "request_documents_proposal",
    title: "Propose a document request",
    description: "Propose a request to a client for documents. A person approves it before anything is sent.",
    kind: "write",
    resource: "vault",
  },
  {
    name: "add_task_comment",
    title: "Add a task comment",
    description: "Report progress on a task as a comment. Score uses this to report back.",
    kind: "report",
    resource: "tasks",
  },
];
