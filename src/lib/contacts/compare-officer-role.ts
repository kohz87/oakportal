import { OfficerRole } from "@/generated/prisma/enums";

// The officer roles in the schema's declaration order (Director first, CEO after Secretary); unknown roles come last.
const ORDER: readonly string[] = Object.values(OfficerRole);

// Orders two officer roles by the usual officer order.
export function compareOfficerRole(a: string, b: string): number {
  const rank = (role: string) => (ORDER.indexOf(role) === -1 ? ORDER.length : ORDER.indexOf(role));
  return rank(a) - rank(b);
}
