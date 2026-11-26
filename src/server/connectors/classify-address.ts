import { isIP } from "node:net";
import type { ClassifiedAddress } from "./address-class";
import { classifyIPv4 } from "./classify-ipv4";
import { classifyIPv6 } from "./classify-ipv6";
import { parseIPv4 } from "./parse-ipv4";

// Sorts one IP address (IPv4 or IPv6, with or without an embedded IPv4) into its address class.
export function classifyAddress(address: string): ClassifiedAddress {
  const version = isIP(address);
  if (version === 4) return { kind: classifyIPv4(parseIPv4(address)), mapped: false };
  if (version === 6) return classifyIPv6(address);
  return { kind: "reserved", mapped: false };
}
