import { jwtVerify } from "jose";
import { GuestAccountError } from "./guest-account-error";
import { jwksForTenant } from "./jwks-for-tenant";
import { MS_CLOCK_SKEW_SECONDS, MS_LOGIN_BASE, MS_STS_BASE } from "./microsoft-constants";

export type MicrosoftIdentity = { oid: string; email: string | null };

// Checks the id_token and returns who it names. Claims: https://learn.microsoft.com/en-us/entra/identity-platform/id-token-claims-reference
// (iss ends /v2.0, aud is the app's client ID, tid the tenant, oid the account's immutable id, nonce must match, preferred_username).
// Signature against the tenant's keys (RS256 only), issuer, audience, expiry (one minute of clock skew), and exp, iat, nonce, tid and
// oid must all be present. tid must be the connector's tenant. Throws on any failure. The tenant ID is already lower-case.
// A guest (an idp claim that is neither the issuer nor the tenant's sts.windows.net address) is refused with GuestAccountError: only the tenant's own members sign in.
// The sign-in name is preferred_username only. Microsoft says it and the email claim cannot be used for authorization, so it only
// picks the staff member at the FIRST link (members' sign-in names are in the tenant's verified domains); after that the oid is the key.
export async function verifyIdToken(idToken: string, expected: { tenantId: string; clientId: string; nonce: string }): Promise<MicrosoftIdentity> {
  const { payload } = await jwtVerify(idToken, jwksForTenant(expected.tenantId), {
    algorithms: ["RS256"],
    issuer: MS_LOGIN_BASE + "/" + expected.tenantId + "/v2.0",
    audience: expected.clientId,
    clockTolerance: MS_CLOCK_SKEW_SECONDS,
    requiredClaims: ["exp", "iat", "nonce", "tid", "oid"],
  });
  if (payload.nonce !== expected.nonce) throw new Error("The id token's nonce does not match.");
  if (typeof payload.tid !== "string" || payload.tid.toLowerCase() !== expected.tenantId) throw new Error("The id token is for another tenant.");
  if (typeof payload.oid !== "string" || payload.oid === "" || payload.oid.length > 64) throw new Error("The id token has no account id.");
  // Microsoft sets idp to the issuer for a member, and some tokens use the older sts.windows.net form of the same tenant.
  const memberIdp = [payload.iss, MS_STS_BASE + "/" + expected.tenantId + "/"];
  if (payload.idp !== undefined && !memberIdp.includes(payload.idp as string)) throw new GuestAccountError("The id token is for a guest account.");
  const address = typeof payload.preferred_username === "string" && payload.preferred_username.includes("@") ? payload.preferred_username : null;
  return { oid: payload.oid, email: address ? address.trim().toLowerCase() : null };
}
