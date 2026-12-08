import { assertGraphUrl } from "./assert-graph-url";
import { GRAPH_BASE_URL } from "./graph-constants";

// A path such as "/users/x/messages" (relative to v1.0) or an absolute Graph address, checked and ready to call.
export function graphUrlOf(path: string): string {
  return assertGraphUrl(path.startsWith("/") ? GRAPH_BASE_URL + path : path);
}
