import { loadSignInConnector } from "./load-sign-in-connector";
import { redirectBaseOf } from "./redirect-base-of";

// Whether the login page shows "Sign in with Microsoft": sign-in is switched on and consistent, and this site is opened on an address Microsoft accepts.
export async function microsoftSignInAvailable(headers: Headers): Promise<boolean> {
  return (await loadSignInConnector()).ok && redirectBaseOf(headers) !== null;
}
