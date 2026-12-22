import { ValidationError } from "@/lib/errors";
import { updateCompanySchema } from "@/server/companies/schemas";

// Checks one value against the shape the company service accepts for its field, so a suggestion a person cannot apply is never proposed.
// Keys the service does not validate on its own are refused, which keeps the list to what intake can write.
export function validateCompanyValue(fieldKey: string, label: string, value: string | number | boolean): void {
  const name = fieldKey.slice("company.".length);
  const shape = (updateCompanySchema.shape as Record<string, { safeParse: (input: unknown) => { success: boolean } } | undefined>)[name];
  if (!shape) throw new ValidationError("The value for " + label + " cannot be set this way. Change the step.");
  if (!shape.safeParse(value).success) throw new ValidationError("The value for " + label + " is not valid. Check the signing or the step.");
}
