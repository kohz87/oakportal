import type { AddressClass } from "./address-class";

const LABEL: Record<AddressClass, string> = {
  public: "Public",
  loopback: "Loopback",
  private: "Private network",
  "link-local": "Link-local",
  unspecified: "Unspecified",
  multicast: "Multicast",
  reserved: "Reserved",
};

export function refused(kind: AddressClass): string {
  return LABEL[kind] + " addresses are not allowed.";
}
