import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { AppError } from "@/lib/errors";
import { acceptHandoff } from "@/server/esigning/public/accept-handoff";
import { makePortalSessionValue } from "@/server/esigning/public/make-portal-session-value";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { allowLinkGet } from "../_lib/allow-link-get";
import { clientInfo } from "../_lib/client-info";
import { portalCookieHeader } from "../_lib/portal-cookie-header";
import { redirectToLink } from "../_lib/redirect-to-link";

const PORTAL_MAX_AGE_SECONDS = 30 * 60;

// The staff hand-off. A valid, unused link from Oakportal opens this recipient's signing session with access verified, and
// sets the portal cookie. Anything else (forged, expired, reused, wrong person, not their turn) goes to the page with a
// notice and no cookie, where the usual link and code rules apply.
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const resolved = await resolveSigningToken(token);
  if (!resolved) return redirectToLink(token, "conflict");
  if (!(await allowLinkGet(token, request.headers))) return redirectToLink(token, "rate");
  const search = new URL(request.url).searchParams;
  const query = { u: search.get("u") ?? "", x: search.get("x") ?? "", m: search.get("m") ?? "", s: search.get("s") ?? "" };
  try {
    const ctx = publicSigningCtx(resolved.workspaceId, "Signer", resolved.recipientId);
    const accepted = await acceptHandoff(ctx, {
      envelopeId: resolved.envelopeId,
      recipientId: resolved.recipientId,
      query,
      ...clientInfo(request),
      now: new Date(),
    });
    if (!accepted) return redirectToLink(token, "handoff");
    const value = makePortalSessionValue(
      getEncryptionKey(),
      { recipientId: resolved.recipientId, sessionVersion: accepted.sessionVersion, userId: accepted.userId, mode: accepted.mode },
      Date.now(),
    );
    const location = "/s/" + encodeURIComponent(token) + (accepted.mode === "auto" ? "?auto=1" : "");
    return new Response(null, {
      status: 303,
      headers: {
        Location: location,
        "Set-Cookie": portalCookieHeader(token, resolved.recipientId, value, PORTAL_MAX_AGE_SECONDS),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AppError) return redirectToLink(token, "handoff");
    throw err;
  }
}
