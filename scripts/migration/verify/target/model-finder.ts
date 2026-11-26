import type { PrismaClient } from "@/generated/prisma/client";

export interface ModelFinder {
  findFirst: (args: { where: Record<string, unknown> }) => Promise<Record<string, unknown> | null>;
}

// The raw Prisma delegate for a model (read only: the verifier never calls create, update or delete).
export function modelFinder(db: PrismaClient, model: string): ModelFinder {
  const name = model.charAt(0).toLowerCase() + model.slice(1);
  const finder = (db as unknown as Record<string, ModelFinder | undefined>)[name];
  if (!finder) throw new Error("Oakportal schema has no model " + model);
  return finder;
}
