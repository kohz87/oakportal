import { resolveIds } from "../../lib/screens/resolve-ids.mjs";
import { signIn } from "../../lib/screens/sign-in.mjs";

// Signs in with CHECK_EMAIL and CHECK_PASSWORD, then resolves the record ids the routes need.
export async function prepareApp(page) {
  await signIn(page);
  await resolveIds(page);
}
