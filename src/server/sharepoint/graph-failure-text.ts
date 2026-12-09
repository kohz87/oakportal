import type { GraphError } from "@/lib/graph/graph-error";

// Plain words for a failed SharePoint call. Never the answer's own text, which is not kept anywhere.
export function graphFailureText(err: GraphError): string {
  if (err.status === 401 || err.status === 403) return "Microsoft refused access to the SharePoint site (" + err.status + "). Check the app's access in Setup › Connectors.";
  if (err.status === 404) return "The SharePoint site, library or folder was not found (404).";
  if (err.status === 429 || err.status >= 500) return "SharePoint is busy or unavailable (" + err.status + "). Try again in a few minutes.";
  return "SharePoint refused the request (" + err.status + ").";
}
