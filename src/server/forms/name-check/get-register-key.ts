import { canonicalizeCompanyName } from "./canonicalize-company-name";

// The typed name as the register is compared in: the structural words joined, with SINGAPORE removed (a register name loses it
// too). Empty when the name holds only ignored words.
export function getRegisterKey(name: string): string {
  return canonicalizeCompanyName(name).identicalKey.replaceAll("SINGAPORE", "");
}
