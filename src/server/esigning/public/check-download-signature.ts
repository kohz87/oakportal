import { timingSafeEqual } from "node:crypto";
import { downloadMac } from "./download-mac";

// True when the signature matches the artifact and expiry and the expiry has not passed.
export function checkDownloadSignature(key: Buffer, artifactId: string, expiresAtSec: string, sig: string, nowMs: number): boolean {
  if (!/^\d{1,12}$/.test(expiresAtSec) || Number(expiresAtSec) * 1000 <= nowMs) return false;
  const expected = Buffer.from(downloadMac(key, artifactId, Number(expiresAtSec)));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
