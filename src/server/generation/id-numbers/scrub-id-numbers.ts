import { AppError } from "@/lib/errors";

// The same error with every decrypted value replaced by "••••" in its message and stack, so a failure that is logged or shown never
// carries an ID number. An AppError stays an AppError (same class and code).
export function scrubIdNumbers(err: unknown, numbers: Iterable<string>): Error {
  const values = [...numbers].filter((value) => value.length > 0);
  const scrub = (text: string) => values.reduce((out, value) => out.split(value).join("••••"), text);
  const source = err instanceof Error ? err : new Error(String(err));
  const message = scrub(source.message);
  const stack = source.stack === undefined ? undefined : scrub(source.stack);
  if (err instanceof AppError) {
    const copy = new AppError(message, err.code, err.httpStatus);
    Object.setPrototypeOf(copy, Object.getPrototypeOf(err));
    copy.name = err.name;
    if (stack !== undefined) copy.stack = stack;
    return copy;
  }
  const copy = new Error(message);
  if (stack !== undefined) copy.stack = stack;
  return copy;
}
