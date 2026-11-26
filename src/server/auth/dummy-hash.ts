import { hashPassword } from "@/lib/auth/hash-password";

let dummy: Promise<string> | undefined;

// Sign-in compares against this hash when the email is unknown, so both cases take about the same time.
export function getDummyHash(): Promise<string> {
  dummy ??= hashPassword("unused-placeholder-Password-0");
  return dummy;
}
