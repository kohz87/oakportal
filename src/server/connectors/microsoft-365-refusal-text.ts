import { GraphError } from "@/lib/graph/graph-error";

// Plain words for a failed Graph call: "refused (403): <what a 403 means for this part>". Only the status and fixed wording are used.
export function microsoft365RefusalText(err: unknown, byStatus: Readonly<Record<number, string>>): string {
  if (!(err instanceof GraphError)) return "failed: could not reach Microsoft Graph.";
  const detail = byStatus[err.status] ?? (err.status >= 500 ? "Microsoft Graph had a problem. Try again." : "Microsoft Graph did not accept the request.");
  return (err.status >= 500 ? "failed (" : "refused (") + err.status + "): " + detail;
}
