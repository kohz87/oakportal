type AddressLike = { addressType: string; isCurrent: boolean; fullAddress: string };

// The current registered office address, else any current address, else null.
export function pickRegisteredAddress(addresses: readonly AddressLike[]): string | null {
  const current = addresses.filter((address) => address.isCurrent);
  const registered = current.find((address) => address.addressType === "REGISTERED_OFFICE");
  const chosen = registered ?? current[0];
  return chosen ? chosen.fullAddress : null;
}
