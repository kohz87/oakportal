import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";

// The plain message for a number typed as NRIC or FIN that fails the check letter (M-series: shape only); null when it is fine
// or the ID type is not checked. This is the one place the rule lives: the contact schema, the contact update and the intake
// applier all call it.
export function idNumberProblem(identificationType: string | null | undefined, idNumber: string | null | undefined): string | null {
  if (!idNumber || (identificationType !== "NRIC" && identificationType !== "FIN")) return null;
  if (checkNricFin(idNumber) !== null) return null;
  return "This " + identificationType + " does not look right. Check the digits and the check letter at the end.";
}
