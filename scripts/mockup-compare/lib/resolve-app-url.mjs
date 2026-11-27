import { BASE_URL } from "./constants.mjs";
import { concretePath } from "../../lib/screens/concrete-path.mjs";
import { resolvedIds } from "../../lib/screens/resolved-ids.mjs";

// The Oakportal URL for a view route. [id] segments take the ids resolved after sign-in, as check-screens does.
// [task] in a query (the tasks drawer, /tasks?task=[task]) takes the first task id found on the Tasks list; [company] in a
// query takes the first company id; [previewcompany] takes a company that has open client-link items (resolvePreviewCompany).
export function resolveAppUrl(route, baseUrl = BASE_URL) {
  const filled = route.replace("[task]", resolvedIds.task || "sample").replace("[previewcompany]", resolvedIds.previewCompany || resolvedIds.company || "sample")
    .replace("[company]", resolvedIds.company || "sample");
  return baseUrl + concretePath(filled);
}
