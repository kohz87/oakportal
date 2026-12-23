import { agreementPrintsSchema, type AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";

// What a pasted agreement block prints, or false when it is not valid: the block is then left out.
export function readAgreementPrints(text: string | null): { prints: AgreementPrints } | false {
  try {
    const parsed = agreementPrintsSchema.safeParse(JSON.parse(text ?? ""));
    return parsed.success && { prints: parsed.data };
  } catch {
    return false;
  }
}
