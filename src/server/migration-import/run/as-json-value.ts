import type { Prisma } from "@/generated/prisma/client";

// Reports are plain data from the engine. The round trip drops anything JSON cannot hold.
export function asJsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
