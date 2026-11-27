import { firstRecordId } from "../../lib/screens/first-record-id.mjs";
import { resolveIds } from "../../lib/screens/resolve-ids.mjs";
import { resolvedIds } from "../../lib/screens/resolved-ids.mjs";
import { resolvePreviewCompany } from "./resolve-preview-company.mjs";
import { signIn } from "../../lib/screens/sign-in.mjs";

// Signs in with CHECK_EMAIL and CHECK_PASSWORD, then resolves the record ids the routes need. Tasks open as a drawer
// (/tasks?task=<id>), so the task id is read from those links when the /tasks/<id> links are not on the list.
export async function prepareApp(page) {
  await signIn(page);
  await resolveIds(page);
  if (!resolvedIds.task) resolvedIds.task = await firstRecordId(page, "/tasks", "/tasks?task=");
  await resolvePreviewCompany(page);
}
