// What a record holds under a name that somebody chose, such as the key of a field. undefined for one it does not hold: without this a field called "constructor" or "toString" would find what every object
// inherits, and take it for an answer.
export function ownValue<T>(record: Readonly<Record<string, T>> | null | undefined, key: string): T | undefined {
  return record != null && Object.hasOwn(record, key) ? record[key] : undefined;
}
