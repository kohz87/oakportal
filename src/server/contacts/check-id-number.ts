import type { z } from "zod";
import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";

// A number typed as NRIC or FIN must pass the check letter (S1234567D style); other ID types are not checked.
export function checkIdNumber(value: { identificationType?: string; idNumber?: string }, ctx: z.RefinementCtx): void {
  if (!value.idNumber || (value.identificationType !== "NRIC" && value.identificationType !== "FIN")) return;
  if (checkNricFin(value.idNumber) === null) {
    ctx.addIssue({
      code: "custom",
      path: ["idNumber"],
      message: "This " + value.identificationType + " does not look right. Check the digits and the check letter at the end.",
    });
  }
}
