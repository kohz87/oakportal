// True for IPv4 127.0.0.0/8, IPv6 ::1 and the IPv4-mapped forms of them.
export function isLoopbackAddress(ip: string): boolean {
  const plain = ip.startsWith("::ffff:") ? ip.slice("::ffff:".length) : ip;
  return plain === "::1" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(plain);
}
