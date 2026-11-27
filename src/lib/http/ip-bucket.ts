import { isIPv6 } from "node:net";

// The part of an address that identifies one visitor for rate limits. An IPv4 address is kept whole. An IPv6 visitor
// controls a whole /64, so the first four groups are the bucket: otherwise one person has billions of fresh addresses.
export function ipBucket(ip: string): string {
  if (!isIPv6(ip)) return ip;
  const lower = ip.toLowerCase().split("%")[0] ?? ip;
  if (lower.includes(".")) return lower; // IPv4-mapped (::ffff:1.2.3.4) is a single IPv4 host
  const [head = "", tail = ""] = lower.split("::");
  const headGroups = head === "" ? [] : head.split(":");
  const tailGroups = lower.includes("::") ? (tail === "" ? [] : tail.split(":")) : [];
  const missing = lower.includes("::") ? 8 - headGroups.length - tailGroups.length : 0;
  const groups = [...headGroups, ...Array<string>(Math.max(missing, 0)).fill("0"), ...tailGroups];
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
