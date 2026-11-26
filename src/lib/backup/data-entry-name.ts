// The archive entry that holds one model's rows, one JSON object per line.
export function dataEntryName(model: string): string {
  return "data/" + model + ".ndjson";
}
