import type { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth/set-session-cookie";
import { GLOBAL_SIGN_IN_KEY, SIGN_IN_GLOBAL, SIGN_IN_PER_ACCOUNT, microsoftSignInKey } from "@/lib/auth/rate-limit/limits";
import { consumeRateLimit } from "@/lib/auth/rate-limit/consume-rate-limit";
import { releaseRateSlot } from "@/lib/auth/rate-limit/release-rate-slot";
import { takeRateSlot } from "@/lib/auth/rate-limit/take-rate-slot";
import { db } from "@/lib/db/client";
import { isUniqueViolation } from "@/server/admin-identity/is-unique-violation";
import { logger } from "@/lib/log/logger";
import { clientIp } from "@/lib/http/client-ip";
import { sameHostRedirect } from "@/lib/http/same-host-redirect";
import { safeNextPath } from "@/lib/surface/path-rules";
import { startSession } from "../start-session";
import { describeFailure } from "./describe-failure";
import { exchangeCode } from "./exchange-code";
import { findMicrosoftUser } from "./find-microsoft-user";
import { flowCookieOptions } from "./flow-cookie-options";
import { linkMicrosoftAccount } from "./link-microsoft-account";
import { loadSignInConnector } from "./load-sign-in-connector";
import { loginRedirect } from "./login-redirect";
import { publicSurfaceRefusal } from "./public-surface-refusal";
import { MS_CALLBACK_PATH, MS_FLOW_COOKIE, type MsMessageKey } from "./microsoft-constants";
import { readFlowCookie } from "./read-flow-cookie";
import { redirectBaseOf } from "./redirect-base-of";
import { refuseMicrosoftSignIn, type MicrosoftRefusal } from "./refuse-microsoft-sign-in";
import { GuestAccountError } from "./guest-account-error";
import { verifyIdToken, type MicrosoftIdentity } from "./verify-id-token";

// /auth/microsoft/callback: Microsoft sends the person back here with a code. The state must match the flow cookie, the code is traded for an
// id_token, the id_token is checked, and the person must already be active staff. Then the same session, cookies, lastLoginAt, audit and
// global rate limit as a password sign-in (startSession, setSessionCookie), and a per-account limit of its own (microsoftSignInKey).
// Every refusal is one fixed message on the login page, and the flow cookie is cleared on every outcome. Before a global slot is granted a
// refusal is only logged; after it, it is also an audit row. Nothing of Microsoft's answer is stored or shown.
export async function finishMicrosoftSignIn(request: NextRequest): Promise<NextResponse> {
  const notHere = publicSurfaceRefusal();
  if (notHere) return notHere;
  const ip = clientIp(request.headers);
  const loaded = await loadSignInConnector();
  if (!loaded.ok) {
    // No rate slot yet: anyone can call this, so it is only logged, never audited.
    await refuseMicrosoftSignIn([], loaded.reason === "off" ? "not switched on" : "set up differently in two workspaces", ip);
    return loginRedirect(request, loaded.reason === "off" ? "failed" : "setup");
  }
  const { connector } = loaded;
  // Over a limit nothing is written to the audit log (as for a password sign-in), or a loop of requests could fill it: the refusal is only logged.
  async function limited(): Promise<NextResponse> {
    await refuseMicrosoftSignIn([], "too many attempts", ip);
    return loginRedirect(request, "limit");
  }
  async function refuse(reason: MicrosoftRefusal, message: MsMessageKey = "failed", userId?: string, workspaceIds: string[] = connector.workspaceIds): Promise<NextResponse> {
    await refuseMicrosoftSignIn(workspaceIds, reason, ip, userId);
    return loginRedirect(request, message);
  }

  // Like a failed password check, every try takes a global slot first; only a sign-in that works gives it back.
  const globalSlot = await takeRateSlot(GLOBAL_SIGN_IN_KEY, SIGN_IN_GLOBAL.limit, SIGN_IN_GLOBAL.windowMs);
  if (!globalSlot) return limited();

  const params = request.nextUrl.searchParams;
  const flow = await readFlowCookie(request.cookies.get(MS_FLOW_COOKIE)?.value);
  if (!flow || params.get("state") !== flow.state) return refuse("state or cookie did not match");
  const code = params.get("code");
  if (params.has("error") || !code) return refuse("Microsoft returned an error");
  const base = redirectBaseOf(request.headers);
  if (!base) return refuse("not on an https address", "https");
  if (flow.redirectUri !== base + MS_CALLBACK_PATH || flow.tenantId !== connector.tenantId || flow.clientId !== connector.clientId) {
    return refuse("settings changed during sign-in");
  }

  let identity: MicrosoftIdentity;
  try {
    const idToken = await exchangeCode({ ...connector, code, verifier: flow.verifier, redirectUri: flow.redirectUri });
    identity = await verifyIdToken(idToken, { tenantId: connector.tenantId, clientId: connector.clientId, nonce: flow.nonce });
  } catch (err) {
    // The class and codes only, so a wrong secret, an unregistered redirect URI or a tenant name can be diagnosed without any token in the log.
    logger.warn("Microsoft sign-in: code or id token refused", describeFailure(err));
    return refuse(err instanceof GuestAccountError ? "guest account" : "code or id token refused");
  }

  const attemptsKey = microsoftSignInKey(identity.email ?? identity.oid);
  if (!(await consumeRateLimit(attemptsKey, SIGN_IN_PER_ACCOUNT.limit, SIGN_IN_PER_ACCOUNT.windowMs))) {
    await releaseRateSlot(globalSlot);
    return limited();
  }
  const match = await findMicrosoftUser(identity, connector.workspaceIds);
  if (!match.ok) return refuse(match.reason, "failed", match.userId, match.workspaceIds);

  let token: string | null;
  try {
    token = await db.$transaction(async (tx) => {
      if (match.firstLink && !(await linkMicrosoftAccount(tx, match.ctx, match.user, identity.oid))) return null;
      return startSession(tx, { user: match.user, ctx: match.ctx, attemptsKey, globalSlot, ip, userAgent: request.headers.get("user-agent") ?? undefined, remember: false, method: "microsoft" });
    });
  } catch (err) {
    // Nothing was written. A unique violation is another user having taken this account id between the check and the link; anything else
    // (a deadlock, a failed session) is not that, so it has its own reason.
    if (isUniqueViolation(err)) return refuse("linked to another Microsoft account", "failed", match.user.id, match.workspaceIds);
    logger.warn("Microsoft sign-in: could not be completed", describeFailure(err));
    return refuse("sign-in could not be completed", "failed", match.user.id, match.workspaceIds);
  }
  if (!token) return refuse("linked to another Microsoft account", "failed", match.user.id, match.workspaceIds);

  const response = sameHostRedirect(request, safeNextPath(flow.next), 303);
  await setSessionCookie(token, false, response.cookies);
  response.cookies.set(MS_FLOW_COOKIE, "", flowCookieOptions(base.startsWith("https:"), true));
  return response;
}
