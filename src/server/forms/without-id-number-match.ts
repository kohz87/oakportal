import type { Prisma } from "@/generated/prisma/client";

// A response's metadata without the ID number hash, which stays on the server (as contacts' hashes do).
export function withoutIdNumberMatch(metadata: Prisma.JsonValue): Prisma.JsonValue {
  if (metadata === null || typeof metadata !== "object" || Array.isArray(metadata)) return metadata;
  const rest = { ...metadata };
  delete rest.idNumberMatch;
  return rest;
}
