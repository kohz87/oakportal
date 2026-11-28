// Throws TypeError unless the value is plain JSON data: strings, finite numbers, booleans, null, arrays, plain objects and Dates.
export function assertPlainJson(value: unknown, path: string): void {
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Not plain JSON at " + path + ": number is not finite");
    return;
  }
  if (value instanceof Date) return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => assertPlainJson(item === undefined ? null : item, path + "[" + i + "]"));
    return;
  }
  if (typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) throw new TypeError("Not plain JSON at " + path + ": class instance");
    for (const [key, item] of Object.entries(value)) if (item !== undefined) assertPlainJson(item, path + "." + key);
    return;
  }
  throw new TypeError("Not plain JSON at " + path + ": " + typeof value);
}
