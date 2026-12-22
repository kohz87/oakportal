import { randomUUID } from "node:crypto";
import { db } from "@/lib/db/client";

// A made-up company with a UEN-shaped text unique in the workspace (the UEN is not checked against any register).
export function makeRecordCompany(workspaceId: string, name: string, uen?: string) {
  return db.company.create({ data: { workspaceId, name, uen: uen ?? "ZZUX" + randomUUID().slice(0, 8).toUpperCase() } });
}
