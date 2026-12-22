// What the repair prints when it stops. A database error can quote the row it refused, so only its name and code are shown; the
// repair's own errors are written for the owner and shown as they are.
export function restoreDroppedErrorText(err: unknown): string {
  if (!(err instanceof Error)) return "Repair failed";
  const code = "code" in err && typeof err.code === "string" ? err.code : null;
  if (code === null && !err.name.startsWith("Prisma") && !err.constructor.name.startsWith("Prisma")) return err.message;
  return "The repair stopped on an error" + (code ? " (" + code + ")" : "") + ". The details are left out because they could quote a client's text.";
}
