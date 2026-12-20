// A displayable address from the ACRA address parts, e.g. "123 MAIN STREET ACME BUILDING #05-01 SINGAPORE 123456". Empty parts are skipped.
export function deriveAcraAddress(parts: {
  block: string;
  streetName: string;
  buildingName: string;
  levelNo: string;
  unitNo: string;
  postalCode: string;
}): string {
  const segments: string[] = [];
  const blockAndStreet = [parts.block, parts.streetName].filter(Boolean).join(" ");
  if (blockAndStreet) segments.push(blockAndStreet);
  if (parts.buildingName) segments.push(parts.buildingName);
  if (parts.levelNo || parts.unitNo) {
    segments.push(`#${parts.levelNo}${parts.unitNo ? `-${parts.unitNo}` : ""}`);
  }
  if (segments.length === 0) return "";
  segments.push("SINGAPORE");
  if (parts.postalCode) segments.push(parts.postalCode);
  return segments.join(" ");
}
