import { SignJWT } from "jose";
import { sessionSecret } from "@/lib/auth/session-secret";
import { MS_FLOW_AUDIENCE, MS_FLOW_TTL_SECONDS } from "./microsoft-constants";
import type { MicrosoftFlow } from "./flow-cookie";

// The flow cookie's value: the flow, signed (HS256, the session secret) with its own audience so it can never pass for a session token,
// and valid for ten minutes.
export async function signFlowCookie(flow: MicrosoftFlow): Promise<string> {
  return new SignJWT({ ...flow })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(MS_FLOW_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + MS_FLOW_TTL_SECONDS)
    .sign(sessionSecret());
}
