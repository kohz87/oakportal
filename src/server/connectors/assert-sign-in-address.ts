import { ValidationError } from "@/lib/errors";
import { isHttpsOrLoopback } from "./is-https-or-loopback";

// Microsoft only returns people to an https address (or localhost), and sign-in's routes refuse any other, so switching it on needs the
// site's address (APP_URL) to be one. Throws a field error on the switch.
export function assertSignInAddress(env: Record<string, string | undefined> = process.env): void {
  if (env.APP_URL && isHttpsOrLoopback(env.APP_URL)) return;
  throw new ValidationError("Some fields are invalid", {
    signInEnabled: ["Sign-in can only be switched on when this site is opened on its https address (or on localhost). Set the site up on https first."],
  });
}
