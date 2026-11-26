import { timingSafeEqual } from "node:crypto";
import { accessSessionMac } from "./access-session-mac";

export function checkAccessSessionValue(
  key: Buffer,
  value: string | undefined,
  recipientId: string,
  sessionVersion: number,
  nowMs: number,
): boolean {
  if (!value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) <= nowMs) return false;
  const expected = Buffer.from(accessSessionMac(key, recipientId + "." + sessionVersion + "." + exp));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
