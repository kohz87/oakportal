export function parseIPv4(address: string): number[] {
  return address.split(".").map(Number);
}
