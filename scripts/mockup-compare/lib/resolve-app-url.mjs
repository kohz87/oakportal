import { BASE_URL } from "./constants.mjs";
import { concretePath } from "../../lib/screens/concrete-path.mjs";
import { resolvedIds } from "../../lib/screens/resolved-ids.mjs";

// The Oakportal URL for a view route. [id] segments take the ids resolved after sign-in, as check-screens does.
// [task] in a query (the tasks drawer, /tasks?task=[task]) takes the first task id found on the Tasks list.
export function resolveAppUrl(route, baseUrl = BASE_URL) {
  return baseUrl + concretePath(route.replace("[task]", resolvedIds.task || "sample"));
}
