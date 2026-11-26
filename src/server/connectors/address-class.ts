export type AddressClass = "public" | "loopback" | "private" | "link-local" | "unspecified" | "multicast" | "reserved";

export interface ClassifiedAddress {
  kind: AddressClass;
  // True for an IPv4 address written inside an IPv6 one (mapped, compatible, NAT64).
  mapped: boolean;
}

export interface AllowedHostOptions {
  kind: "http" | "smtp";
  port: number;
}
