import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";

// A code-protected signer who has signed, and came back later without the code, needs the code again to reach the files.
export function needsCodeForFiles(session: Pick<SigningSessionView, "state" | "recipient">, accessVerified: boolean): boolean {
  return session.recipient.requiresAccessCode && !accessVerified && session.recipient.status === "SIGNED" && (session.state === "signed" || session.state === "completed");
}
