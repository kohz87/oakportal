import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { findFormerPerson } from "../sources/find-former-person";

// The refusal of a picked person the company no longer lists, by name where the person asking may know it.
export async function stalePickError(ctx: Ctx, input: { companyId: string; key: string }): Promise<ValidationError> {
  const { name } = await findFormerPerson(ctx, { companyId: input.companyId, key: pickRecordKey(input.key), since: new Date(0) });
  return new ValidationError(name ? name + " is no longer one of the people this company lists here. Choose again." : "Some chosen people are no longer available. Choose them again.");
}
