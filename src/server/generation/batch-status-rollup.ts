export type BatchRollupStatus = "DRAFT" | "PARTIAL" | "COMPLETED" | "FAILED";

// A batch is COMPLETED when every item is generated, FAILED when every item failed, PARTIAL when some are
// generated, and DRAFT before any.
export function rollupBatchStatus(itemStatuses: readonly string[]): BatchRollupStatus {
  const generated = itemStatuses.filter((status) => status === "GENERATED").length;
  if (itemStatuses.length > 0 && generated === itemStatuses.length) return "COMPLETED";
  if (itemStatuses.length > 0 && itemStatuses.every((status) => status === "FAILED")) return "FAILED";
  if (generated > 0) return "PARTIAL";
  return "DRAFT";
}

