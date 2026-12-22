import { timingSafeEqual } from "node:crypto";
import { nameCheckProofMac } from "./name-check-proof-mac";

// True only for a proof made for this form, question and name, that has not run out. Compared in constant time. Never throws.
export function isNameCheckProofValid(input: { proof: string; formId: string; fieldKey: string; name: string; nowMs: number }): boolean {
  try {
    const dot = input.proof.indexOf(".");
    if (dot < 1) return false;
    const seconds = input.proof.slice(0, dot);
    if (!/^\d+$/.test(seconds)) return false;
    const expiresAtSec = Number(seconds);
    if (!Number.isSafeInteger(expiresAtSec) || expiresAtSec * 1000 <= input.nowMs) return false;
    const expected = Buffer.from(nameCheckProofMac(input.formId, input.fieldKey, input.name, expiresAtSec), "utf8");
    const given = Buffer.from(input.proof.slice(dot + 1), "utf8");
    return expected.length === given.length && timingSafeEqual(expected, given);
  } catch {
    return false;
  }
}
