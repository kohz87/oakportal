// The six-digit postal code at the end of a Singapore address.
export function postalCodeOf(address: string): string | null {
  const match = /(\d{6})\s*$/.exec(address);
  return match ? match[1] : null;
}
