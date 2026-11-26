// What an MCP form or button gets back from its server action.
export interface McpActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  message?: string;
  /** Shown once after a token or a Score connection is made. Never stored in the browser. */
  revealed?: { label: string; token: string };
}
