import type { Party } from "./party-types";

// Whom one company offers for a list, each once: its officers first, then the shareholders who are not among them.
export function offeredTo({ officers, shareholders }: { officers: Party[]; shareholders: Party[] }): Party[] {
  return [...officers, ...shareholders.filter((party) => !officers.some((one) => one.key === party.key))];
}
