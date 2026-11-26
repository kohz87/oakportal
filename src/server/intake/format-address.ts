// An address value on one line: "12, Kopi Lane, #03-01, Singapore 049483". Missing parts are left out.
export function formatAddress(value: Record<string, unknown>): string {
  const text = (key: string) => (typeof value[key] === "string" ? (value[key] as string).trim() : "");
  const floor = [text("level"), text("unit")].filter(Boolean).join("-");
  const parts = [text("block"), text("streetName"), floor ? "#" + floor : "", text("buildingName")];
  const postal = text("postalCode");
  if (postal) parts.push("Singapore " + postal);
  return parts.filter(Boolean).join(", ");
}
