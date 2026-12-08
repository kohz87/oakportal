import type { GraphCredentials } from "@/lib/graph/graph-credentials";
import { freshGraphToken } from "@/lib/graph/fresh-graph-token";
import { microsoft365RefusalText } from "./microsoft-365-refusal-text";
import type { Microsoft365TestPart } from "./microsoft-365-test-part";

// The sign-in with the app registration. The token is always a new one (never the cached one) and replaces the cached one, so a permission just
// granted is seen. It is returned for the other parts and never leaves this process.
export async function testMicrosoft365Token(credentials: GraphCredentials, timeoutMs?: number): Promise<{ part: Microsoft365TestPart; token: string | null }> {
  try {
    return { part: { name: "Token", ok: true, text: "ok" }, token: await freshGraphToken(credentials, undefined, timeoutMs) };
  } catch (err) {
    const text = microsoft365RefusalText(err, { 400: "check the tenant ID and client ID.", 401: "check the client ID and client secret (it may have expired)." });
    return { part: { name: "Token", ok: false, text }, token: null };
  }
}
