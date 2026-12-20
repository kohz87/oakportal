// The input name of a nested choice group: child:KEY:option (the option is its index in the question).
export function childInputName(key: string, option: number): string {
  return "child:" + key + ":" + option;
}
