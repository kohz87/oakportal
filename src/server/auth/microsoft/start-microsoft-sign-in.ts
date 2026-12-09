import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/http/client-ip";
import { safeNextPath } from "@/lib/surface/path-rules";
import { flowCookieOptions } from "./flow-cookie-options";
import { loadSignInConnector } from "./load-sign-in-connector";
import { loginRedirect } from "./login-redirect";
import { publicSurfaceRefusal } from "./public-surface-refusal";
import { MS_CALLBACK_PATH, MS_FLOW_COOKIE, MS_LOGIN_BASE, MS_SCOPE } from "./microsoft-constants";
import { pkceChallengeOf } from "./pkce-challenge-of";
import { randomUrlSafe } from "./random-url-safe";
import { redirectBaseOf } from "./redirect-base-of";
import { refuseMicrosoftSignIn } from "./refuse-microsoft-sign-in";
import { signFlowCookie } from "./sign-flow-cookie";

// /auth/microsoft/start: makes the state, nonce and PKCE verifier, keeps them in a ten-minute signed cookie for the callback only, and sends
// the person to Microsoft's authorize address (code flow, S256, select_account; response_mode stays query so the SameSite=Lax cookie comes back).
// Page: https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow
export async function startMicrosoftSignIn(request: NextRequest): Promise<NextResponse> {
  const notHere = publicSurfaceRefusal();
  if (notHere) return notHere;
  const ip = clientIp(request.headers);
  const loaded = await loadSignInConnector();
  if (!loaded.ok) {
    // Start takes no rate slot and anyone can call it, so a refusal here is only logged, never audited.
    await refuseMicrosoftSignIn([], loaded.reason === "off" ? "not switched on" : "set up differently in two workspaces", ip);
    return loginRedirect(request, loaded.reason === "off" ? "failed" : "setup");
  }
  const { connector } = loaded;
  const base = redirectBaseOf(request.headers);
  if (!base) {
    await refuseMicrosoftSignIn([], "not on an https address", ip);
    return loginRedirect(request, "https");
  }
  const redirectUri = base + MS_CALLBACK_PATH;
  const flow = {
    state: randomUrlSafe(),
    nonce: randomUrlSafe(),
    verifier: randomUrlSafe(),
    tenantId: connector.tenantId,
    clientId: connector.clientId,
    redirectUri,
    next: safeNextPath(request.nextUrl.searchParams.get("next")),
  };
  const authorize = new URL(MS_LOGIN_BASE + "/" + encodeURIComponent(connector.tenantId) + "/oauth2/v2.0/authorize");
  authorize.search = new URLSearchParams({
    client_id: connector.clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    scope: MS_SCOPE,
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: pkceChallengeOf(flow.verifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  const response = NextResponse.redirect(authorize, 303);
  response.cookies.set(MS_FLOW_COOKIE, await signFlowCookie(flow), flowCookieOptions(base.startsWith("https:")));
  return response;
}
