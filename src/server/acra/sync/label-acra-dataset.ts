import { ACRA_DATASET_IDS } from "./acra-sync-config";

// The name of a dataset for people: its first letter (A to Z), "Others" for the last one, or the id when it is not one of the 27.
export function labelAcraDataset(datasetId: string): string {
  const index = ACRA_DATASET_IDS.indexOf(datasetId);
  if (index < 0) return datasetId;
  return index < 26 ? String.fromCharCode(65 + index) : "Others";
}
