// A reason for a failure that is safe to put in a report: a Prisma error code or a fixed message of ours. Database error text
// is never used, because it echoes row values (names, emails, ID numbers).
export function safeReason(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string" && /^[A-Za-z0-9_]{1,16}$/.test(code)) return "database error " + code;
  const name = error instanceof Error ? error.name : "";
  if (name.startsWith("PrismaClient")) return "database error (" + name + ")";
  if (error instanceof Error && error.message.length <= 200 && !error.message.includes("\n")) return error.message;
  return "unexpected error";
}
