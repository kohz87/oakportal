import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";

// Consent can only be given after the access code, so being asked for the code again after consent means the session lapsed.
export function sessionLapsed(session: Pick<SigningSessionView, "state" | "recipient">): boolean {
  return session.state === "code" && session.recipient.consentedAt != null;
}
