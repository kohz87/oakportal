// The input name of an Other box: detail:KEY:option, or detail:KEY:option:child for a nested choice.
export function detailInputName(key: string, option: number, child?: number): string {
  return "detail:" + key + ":" + option + (child === undefined ? "" : ":" + child);
}
