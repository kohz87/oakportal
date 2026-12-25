import { POST as autoSignPost } from "@/app/(public)/s/[token]/auto-sign/route";
import { POST as consentPost } from "@/app/(public)/s/[token]/consent/route";
import { POST as declinePost } from "@/app/(public)/s/[token]/decline/route";
import { POST as signPost } from "@/app/(public)/s/[token]/sign/route";
import { SIGN_NOW_ORIGIN } from "./sign-now-origin";

const ROUTES = { "auto-sign": autoSignPost, consent: consentPost, decline: declinePost, sign: signPost };

// Presses one of the signing page's buttons: a plain form post with this browser's cookie.
export function pressSigning(browser: { token: string; cookie: string }, path: keyof typeof ROUTES, form: Record<string, string> = {}) {
  // The routes read a capped form, which needs a declared length.
  const body = new URLSearchParams(form).toString();
  const headers: Record<string, string> = { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)) };
  if (browser.cookie) headers.cookie = browser.cookie;
  const request = new Request(SIGN_NOW_ORIGIN + "/s/" + encodeURIComponent(browser.token) + "/" + path, { method: "POST", headers, body });
  return ROUTES[path](request, { params: Promise.resolve({ token: browser.token }) });
}
