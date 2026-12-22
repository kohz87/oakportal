// The person behind an entry of a list: the second shareholding of "contact:a" is "contact:a#2".
export function personRecordKey(key: string): string {
  return key.replace(/#\d+$/, "");
}
