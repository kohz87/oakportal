import { jwtVerify } from "jose";
import { sessionSecret } from "@/lib/auth/session-secret";
import type { MicrosoftFlow } from "./flow-cookie";
import { MS_FLOW_AUDIENCE } from "./microsoft-constants";

const FIELDS = ["state", "nonce", "verifier", "tenantId", "clientId", "redirectUri", "next"] as const;

// The flow from the cookie, or null when it is missing, forged, for something else or older than ten minutes.
export async function readFlowCookie(value: string | undefined): Promise<MicrosoftFlow | null> {
  if (!value) return null;
  try {
    const { payload } = await jwtVerify(value, sessionSecret(), { algorithms: ["HS256"], audience: MS_FLOW_AUDIENCE, requiredClaims: ["exp"] });
    const flow: Record<string, unknown> = {};
    for (const field of FIELDS) {
      if (typeof payload[field] !== "string") return null;
      flow[field] = payload[field];
    }
    return flow as MicrosoftFlow;
  } catch {
    return null;
  }
}
