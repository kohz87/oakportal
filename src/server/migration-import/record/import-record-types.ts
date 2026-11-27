import type { OakcloudImport, OakcloudImportStatus } from "@/generated/prisma/client";

export type { OakcloudImportStatus };
export type OakcloudImportRow = OakcloudImport;

// What the import engine reports for one step: which workspace and module are running, and how far along.
export type ImportProgress = {
  phase: "extract" | "migrate" | "verify";
  workspace?: string;
  module?: string;
  done: number;
  total: number;
};
