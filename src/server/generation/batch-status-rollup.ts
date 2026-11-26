export type BatchRollupStatus = "DRAFT" | "PARTIAL" | "COMPLETED";

// A batch is COMPLETED when every item is generated, PARTIAL when some are, and DRAFT before any.
export function rollupBatchStatus(itemStatuses: readonly string[]): BatchRollupStatus {
  const generated = itemStatuses.filter((status) => status === "GENERATED").length;
  if (itemStatuses.length > 0 && generated === itemStatuses.length) return "COMPLETED";
  if (generated > 0) return "PARTIAL";
  return "DRAFT";
}

