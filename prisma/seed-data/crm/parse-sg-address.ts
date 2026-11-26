export type SeedAddress = {
  fullAddress: string;
  block: string | null;
  streetName: string;
  level: string | null;
  unit: string | null;
  postalCode: string;
};

// "18 Boon Lay Way, #04-112, Singapore 609966" -> parts. Unit numbers follow the #level-unit form.
export function parseSgAddress(fullAddress: string): SeedAddress {
  const parts = fullAddress.split(", ");
  const [street = "", second = "", last = ""] = parts;
  const postal = /(\d{6})$/.exec(last)?.[1] ?? "";
  const streetMatch = /^(\d+[A-Z]?) (.+)$/.exec(street);
  const unitMatch = /^#(\d+)-(\d+)$/.exec(second);
  return {
    fullAddress,
    block: streetMatch?.[1] ?? null,
    streetName: streetMatch?.[2] ?? street,
    level: unitMatch?.[1] ?? null,
    unit: unitMatch?.[2] ?? null,
    postalCode: postal,
  };
}
