import { GRAPH_SCOPE, GRAPH_TIMEOUT_MS, LOGIN_BASE_URL } from "./graph-constants";
import { GraphError } from "./graph-error";
import type { GraphCredentials } from "./graph-credentials";

export interface FetchedToken {
  token: string;
  expiresIn: number;
}

// Client-credentials token request to Microsoft Entra ID. Reads globalThis.fetch at call time.
export async function fetchGraphToken(settings: GraphCredentials, timeoutMs: number = GRAPH_TIMEOUT_MS): Promise<FetchedToken> {
  const url = LOGIN_BASE_URL + "/" + encodeURIComponent(settings.tenantId) + "/oauth2/v2.0/token";
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: settings.clientId,
    client_secret: settings.clientSecret,
    scope: GRAPH_SCOPE,
  });
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    // The secret is in the body: a redirect (307, 308) would send it on to another host, so none is followed.
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status >= 300 && res.status < 400) throw new GraphError(res.status, "Microsoft sent a redirect instead of a token.");
  if (!res.ok) throw new GraphError(res.status, "Could not get a Microsoft Graph token.");
  const json = (await res.json()) as { access_token?: unknown; expires_in?: unknown };
  if (typeof json.access_token !== "string" || typeof json.expires_in !== "number") {
    throw new GraphError(502, "Unexpected token response from Microsoft.");
  }
  return { token: json.access_token, expiresIn: json.expires_in };
}
