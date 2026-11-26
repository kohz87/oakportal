import { ValidationError } from "@/lib/errors";
import { isRecord } from "./is-record";

function rejectRelation(model: string, key: string): never {
  throw new ValidationError(`Relation "${key}" is not allowed on ${model} queries`, {
    [key]: ["This relation cannot be requested here."],
  });
}

// Rejects include/select arguments that load relations not named in allowRelations.
// include: every key that is requested (truthy value) must be allowed.
// select: a nested object value is a relation selection and must be allowed.
// Note: a plain `true` in select is indistinguishable from a scalar without the schema,
// so callers that need strict relation control must pass the relation names explicitly.
export function assertSafeQueryArgs(model: string, args: unknown, allowRelations: readonly string[] = []): void {
  if (!isRecord(args)) return;

  if (args.include !== undefined && args.include !== null) {
    if (!isRecord(args.include)) {
      throw new ValidationError(`include on ${model} must be an object`, { include: ["Invalid include."] });
    }
    for (const [key, value] of Object.entries(args.include)) {
      if (value === false || value === undefined) continue;
      if (!allowRelations.includes(key)) rejectRelation(model, key);
    }
  }

  if (isRecord(args.select)) {
    for (const [key, value] of Object.entries(args.select)) {
      if (!isRecord(value)) continue;
      if (!allowRelations.includes(key)) rejectRelation(model, key);
    }
  }
}
