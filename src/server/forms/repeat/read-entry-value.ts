// Reads one entry's stored value from a repeating column, a legacy single-row scalar, or a flat multiple-choice list.
export function readEntryValue(type: string, raw: unknown, entry: number): unknown {
  if (!Number.isInteger(entry) || entry < 0) return type === "MULTIPLE_CHOICE" ? [] : undefined;

  if (Array.isArray(raw)) {
    if (type === "MULTIPLE_CHOICE") {
      if (raw.some(Array.isArray)) {
        const slot = raw[entry];
        return Array.isArray(slot) ? slot : [];
      }
      return entry === 0 ? raw : [];
    }
    return raw[entry];
  }

  return entry === 0 ? raw : undefined;
}
