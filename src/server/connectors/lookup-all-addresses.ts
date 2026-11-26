import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { fieldError } from "./connector-field-error";

// Every address of a name (an IP literal is its own address). Any failure to resolve is a field error.
export async function lookupAll(name: string): Promise<string[]> {
  if (isIP(name)) return [name];
  let found: { address: string }[];
  try {
    found = await lookup(name, { all: true, verbatim: true });
  } catch {
    throw fieldError("host", "That host could not be found.");
  }
  if (found.length === 0) throw fieldError("host", "That host could not be found.");
  return found.map((entry) => entry.address);
}
