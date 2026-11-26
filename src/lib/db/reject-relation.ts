import { ValidationError } from "@/lib/errors";

export function rejectRelation(model: string, key: string): never {
  throw new ValidationError(`Relation "${key}" is not allowed on ${model} queries`, {
    [key]: ["This relation cannot be requested here."],
  });
}
