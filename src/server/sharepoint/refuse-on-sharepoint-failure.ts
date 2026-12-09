import { ConflictError } from "@/lib/errors";
import { GraphError } from "@/lib/graph/graph-error";
import { SharePointNeedsPerson } from "@/lib/sharepoint/sharepoint-needs-person";
import { graphFailureText } from "./graph-failure-text";

// For what a person does: runs the SharePoint calls, and when Microsoft says no (a 403 on a folder the app may read but not write, a 404, a busy site) or
// a name cannot be used, the person gets that in plain words (a ConflictError) instead of "Something went wrong".
export async function refuseOnSharePointFailure<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof GraphError) throw new ConflictError(graphFailureText(err));
    if (err instanceof SharePointNeedsPerson) throw new ConflictError(err.message);
    throw err;
  }
}
