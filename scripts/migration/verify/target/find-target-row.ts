import type { PrismaClient } from "@/generated/prisma/client";
import type { TableSpec } from "../../migrate/engine/types";
import { modelFinder } from "./model-finder";

// The stored row a source row maps to: found by its key fields (the id unless the spec names others). Read only.
export async function findTargetRow(db: PrismaClient, spec: TableSpec, data: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const where: Record<string, unknown> = {};
  for (const key of spec.keyFields ?? ["id"]) {
    const value = data[key];
    if (value === null || value === undefined) return null;
    where[key] = value;
  }
  return modelFinder(db, spec.target).findFirst({ where });
}
