import { errorCode } from "./error-code";

const NAME = /^[A-Za-z0-9_."-]{1,64}$/;

// What MIGRATION_DEBUG may print for a failed write: the Prisma error code and the names of the fields it names.
// Never the message, which echoes row values (names, emails).
export function describeWriteError(err: unknown): string {
  const meta = (err as { meta?: Record<string, unknown> } | null)?.meta ?? {};
  const raw = [meta.target, meta.field_name, meta.column, meta.column_name].flat();
  const names = raw.filter((v): v is string => typeof v === "string" && NAME.test(v));
  return names.length === 0 ? errorCode(err) : errorCode(err) + " (fields: " + names.join(", ") + ")";
}
