import { createHmac } from "node:crypto";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";

// D-10: client requests get new link tokens. A token is derived with HMAC from the encryption key and the workspace and
// request ids, so a re-run gives the same token and nobody outside the server can compute it. No link is re-sent.
export function requestToken(workspaceId: string, requestId: string): string {
  return createHmac("sha256", getEncryptionKey()).update("client-request:" + workspaceId + ":" + requestId).digest("base64url");
}
