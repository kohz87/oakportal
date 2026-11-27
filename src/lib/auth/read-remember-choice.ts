import { cookies } from "next/headers";
import { rememberCookieName } from "./remember-cookie-name";

// Whether the signed-in person ticked "Keep me signed in". Without the marker (an older sign-in) the answer is no, so a new
// session cookie never lasts longer than the person chose.
export async function readRememberChoice(): Promise<boolean> {
  return (await cookies()).get(rememberCookieName())?.value === "1";
}
