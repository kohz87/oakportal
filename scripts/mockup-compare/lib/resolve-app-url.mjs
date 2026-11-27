import { BASE_URL } from "./constants.mjs";
import { concretePath } from "../../lib/screens/concrete-path.mjs";

// The Oakportal URL for a view route. [id] segments take the ids resolved after sign-in, as check-screens does.
export function resolveAppUrl(route, baseUrl = BASE_URL) {
  return baseUrl + concretePath(route);
}
