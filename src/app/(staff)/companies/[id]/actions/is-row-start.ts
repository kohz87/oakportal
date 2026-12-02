// Whether a field-error key is a service row's start date ("items.0.startDate").
export function isRowStart(key: string): boolean {
  return /^items\.\d+\.startDate$/.test(key);
}
