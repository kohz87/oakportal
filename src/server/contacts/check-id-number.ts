import type { z } from "zod";
import { idNumberProblem } from "./id-number-problem";

// A number typed as NRIC or FIN must pass the check letter (S1234567D style); other ID types are not checked.
export function checkIdNumber(value: { identificationType?: string; idNumber?: string }, ctx: z.RefinementCtx): void {
  const message = idNumberProblem(value.identificationType, value.idNumber);
  if (message) ctx.addIssue({ code: "custom", path: ["idNumber"], message });
}
