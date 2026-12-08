// True when a database error was caused by the message's own values (a text too long for its column, a character the database refuses),
// so saving the same message again can never work. Any other error (a lost connection, a pool timeout) says nothing about the message.
// Prisma's text is read here to tell the kind and is never kept or logged.
export function isOwnValueError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const { code, name, message } = err as { code?: unknown; name?: unknown; message?: unknown };
  if (code === "P2000" || name === "PrismaClientValidationError") return true;
  return typeof message === "string" && /invalid byte sequence|value too long|null character/i.test(message);
}
