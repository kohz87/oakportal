import type { LivePerson } from "@/lib/live-doc/live-state-schema";

// Whether an entry of a list was read from the company's record: they were chosen for their post or holding there.
export function isFromCompany({ fields }: Pick<LivePerson, "fields">): boolean {
  return Object.values(fields).some(({ source }) => source === "company");
}
