import { createHmac, timingSafeEqual } from "node:crypto";
import { deriveSubkey } from "@/lib/crypto/derive-subkey";
import type { ReceiptScope } from "./receipt-scope";

const SHAPE = /^(page|mail)\.([A-Za-z0-9_-]{1,64})\.(\d{1,12})\.([A-Za-z0-9_-]{43})$/;

// Reads a receipt token for this form and these allowed scopes. Null for anything wrong: a bad shape, a scope not allowed, an expired token, a
// wrong mac (compared in constant time). Never throws.
export function checkReceiptToken(
  token: string,
  formId: string,
  scopes: readonly ReceiptScope[],
  nowMs: number,
): { submissionId: string; scope: ReceiptScope } | null {
  try {
    const match = SHAPE.exec(token);
    if (!match) return null;
    const scope = match[1] as ReceiptScope;
    if (!scopes.includes(scope)) return null;
    const submissionId = match[2]!;
    const expiresAtSec = Number(match[3]);
    if (!Number.isSafeInteger(expiresAtSec) || nowMs >= expiresAtSec * 1000) return null;
    const message = "form-receipt:" + scope + ":" + formId + ":" + submissionId + "." + expiresAtSec;
    const expected = createHmac("sha256", deriveSubkey("form-receipt")).update(message).digest();
    const given = Buffer.from(match[4]!, "base64url");
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    return { submissionId, scope };
  } catch {
    return null;
  }
}
