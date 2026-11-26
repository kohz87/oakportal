// The eight 16-bit groups of an IPv6 address, or null when it does not parse.
export function ipv6Groups(address: string): number[] | null {
  let s = address.toLowerCase().split("%")[0];
  const tail = s.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const q = tail[2].split(".").map(Number);
    s = tail[1] + ((q[0] << 8) | q[1]).toString(16) + ":" + ((q[2] << 8) | q[3]).toString(16);
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const after = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = halves.length === 2 ? 8 - head.length - after.length : 0;
  if (halves.length === 1 ? head.length !== 8 : fill < 1) return null;
  const parts = [...head, ...Array<string>(fill).fill("0"), ...after];
  if (parts.length !== 8) return null;
  const groups = parts.map((part) => (/^[0-9a-f]{1,4}$/.test(part) ? parseInt(part, 16) : NaN));
  return groups.every(Number.isFinite) ? groups : null;
}
