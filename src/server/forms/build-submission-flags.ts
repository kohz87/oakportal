import type { FormField } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import type { ValidatedAnswers } from "./answer-types";
import { buildProposalFlags } from "./build-proposal-flags";
import { hasDuplicateContactIdNumber } from "./find-duplicate-contact-id";
import { isIdNumberField } from "./is-id-number-field";

// Intake flags for one response: an ID number another contact already holds, and a company mapping with no company yet.
export async function buildSubmissionFlags(
  ctx: Ctx,
  input: { fields: readonly FormField[]; values: ValidatedAnswers; contactId: string | null; companyId: string | null; mapsCompany: boolean },
): Promise<string[]> {
  let possibleDuplicate = false;
  for (const field of input.fields) {
    const value = input.values[field.key];
    if (!isIdNumberField(field) || typeof value !== "string") continue;
    if (await hasDuplicateContactIdNumber(ctx, hashIdNumber(value), input.contactId)) possibleDuplicate = true;
  }
  return buildProposalFlags({ possibleDuplicate, newCompany: input.mapsCompany && input.companyId === null });
}
