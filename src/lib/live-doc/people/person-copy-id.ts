const PRIME = BigInt("0x100000001b3");
const START = BigInt("0xcbf29ce484222325");

// The id of one person's copy of a repeated section. It is worked out from the two alone (FNV-1a, which the browser and the server compute alike),
// so a person who is taken out and brought back gets the same id, and a reference to their copy still finds it.
export function personCopyId(sectionId: string, personKey: string): string {
  let hash = START;
  for (const byte of new TextEncoder().encode(sectionId + "\n" + personKey)) hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * PRIME);
  return sectionId.slice(0, 47) + "_" + hash.toString(16).padStart(16, "0");
}
