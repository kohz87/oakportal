import { ACRA_DATASET_ALLOWANCE, ACRA_MIN_KEPT_RATIO } from "./acra-sync-config";

export interface ShrunkAcraDataset {
  datasetId: string;
  previous: number;
  kept: number;
}

// Every dataset that kept far fewer rows than before: under the minimum share of its own previous count and more than the allowance below
// it (a dataset down to 0 counts). A dataset with no previous count (the first sync, or one from before the counts were saved) is not checked.
// previousCounts is a stored Json, so anything that is not a positive number is ignored.
export function findShrunkAcraDatasets(previousCounts: Record<string, unknown>, keptCounts: Record<string, number>): ShrunkAcraDataset[] {
  const shrunk: ShrunkAcraDataset[] = [];
  for (const [datasetId, kept] of Object.entries(keptCounts)) {
    const previous = previousCounts[datasetId];
    if (typeof previous !== "number" || !(previous > 0)) continue;
    if (kept < previous * ACRA_MIN_KEPT_RATIO && previous - kept > ACRA_DATASET_ALLOWANCE) shrunk.push({ datasetId, previous, kept });
  }
  return shrunk;
}
