// One parameter default as a typed value. A number that does not parse stays text, so the service rejects it.
export function typedParameterValue(type: string, text: string): unknown {
  if (type === "INTEGER") return /^-?\d+$/.test(text) ? Number(text) : text;
  if (type === "DECIMAL") {
    const value = Number(text);
    return text !== "" && Number.isFinite(value) ? value : text;
  }
  if (type === "BOOLEAN") {
    if (text === "true") return true;
    if (text === "false") return false;
    return text;
  }
  return text;
}
