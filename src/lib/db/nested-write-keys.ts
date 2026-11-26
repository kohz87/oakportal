// Prisma nested write operators. A relation value containing any of these is a nested write.
export const NESTED_WRITE_KEYS = [
  "create",
  "createMany",
  "connect",
  "connectOrCreate",
  "upsert",
  "set",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
  "disconnect",
] as const;
