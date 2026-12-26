import { createHmac } from "node:crypto";
import { deriveSubkey } from "@/lib/crypto/derive-subkey";

// A section the server made for one document, as text, with the server's own mark on it. The browser only carries it: it puts the section on the page, and hands it back when the document is saved.
export type SignedSection = { json: string; mac: string };

// The mark of one such text: HMAC-SHA256 (base64url) under a key of its own, for this document of this workspace only. The message is a JSON array, so no two different inputs give the same text.
export function sectionMac(workspaceId: string, documentId: string, json: string): string {
  return createHmac("sha256", deriveSubkey("live-section")).update(JSON.stringify(["live-section", workspaceId, documentId, json])).digest("base64url");
}
