import { MS_LOGIN_BASE, MS_SCOPE, MS_TIMEOUT_MS } from "./microsoft-constants";

export type CodeExchange = { tenantId: string; clientId: string; clientSecret: string; code: string; verifier: string; redirectUri: string };

// Trades the authorization code for the id_token at the tenant's token endpoint (client secret and the PKCE verifier).
// Pages: https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow (token request) and
// https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc (endpoint). Reads globalThis.fetch at call time.
// The secret is in the body, so no redirect is followed. Throws a fixed message (the status and Microsoft's error code only): the answer's text is never passed on (it could hold a token).
export async function exchangeCode(input: CodeExchange): Promise<string> {
  const res = await fetch(MS_LOGIN_BASE + "/" + encodeURIComponent(input.tenantId) + "/oauth2/v2.0/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: input.clientId,
      client_secret: input.clientSecret,
      code: input.code,
      redirect_uri: input.redirectUri,
      code_verifier: input.verifier,
      scope: MS_SCOPE,
    }),
    redirect: "manual",
    signal: AbortSignal.timeout(MS_TIMEOUT_MS),
  });
  if (!res.ok) {
    // Microsoft's error code (for example invalid_client) is a fixed word and helps an admin; its description and body are never read out.
    const error = ((await res.json().catch(() => ({}))) as { error?: unknown }).error;
    throw new Error("Microsoft refused the code (" + res.status + (typeof error === "string" && /^[a-z_]{1,64}$/.test(error) ? ", " + error : "") + ").");
  }
  const json = (await res.json()) as { id_token?: unknown };
  if (typeof json.id_token !== "string" || json.id_token === "") throw new Error("Microsoft sent no id token.");
  return json.id_token;
}
