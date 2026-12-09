import { GRAPH_URL_PREFIX } from "./graph-constants";
import { GraphError } from "./graph-error";

// The address to call, or a refusal. Only https://graph.microsoft.com/v1.0/ is accepted, after the address is normalised (so ".." and
// "@" tricks cannot leave it). A nextLink, deltaLink or any other address from an answer goes through here before a token goes with it.
export function assertGraphUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new GraphError(400, "Refused: not a valid Microsoft Graph address.");
  }
  if (!parsed.href.startsWith(GRAPH_URL_PREFIX) || parsed.username !== "" || parsed.password !== "") {
    throw new GraphError(400, "Refused: the address is not on Microsoft Graph.");
  }
  return parsed.href;
}
