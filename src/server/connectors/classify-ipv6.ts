import type { ClassifiedAddress } from "./address-class";
import { classifyIPv4 } from "./classify-ipv4";
import { ipv6Groups } from "./ipv6-groups";

export function classifyIPv6(address: string): ClassifiedAddress {
  const g = ipv6Groups(address);
  if (!g) return { kind: "reserved", mapped: false };
  const embedded = (): ClassifiedAddress => ({
    kind: classifyIPv4([g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255]),
    mapped: true,
  });
  const upperZero = g.slice(0, 5).every((group) => group === 0);
  if (g.every((group) => group === 0)) return { kind: "unspecified", mapped: false };
  if (upperZero && g[5] === 0 && g[6] === 0 && g[7] === 1) return { kind: "loopback", mapped: false };
  if (upperZero && g[5] === 0xffff) return embedded();
  if (upperZero && g[5] === 0) return embedded();
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((group) => group === 0)) return embedded();
  if ((g[0] & 0xfe00) === 0xfc00) return { kind: "private", mapped: false };
  if ((g[0] & 0xffc0) === 0xfe80) return { kind: "link-local", mapped: false };
  if ((g[0] & 0xff00) === 0xff00) return { kind: "multicast", mapped: false };
  return { kind: "public", mapped: false };
}
