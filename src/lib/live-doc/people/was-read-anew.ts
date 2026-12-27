import type { LivePerson } from "@/lib/live-doc/live-state-schema";

// Whether an entry is somebody who left the company and was added again from the contacts, as a person of their own: what the company's record said of them is now what the contact says. Typing over a value never does that.
export function wasReadAnew(old: Pick<LivePerson, "fields"> | undefined, now: Pick<LivePerson, "fields">): boolean {
  return old !== undefined && Object.entries(old.fields).some(([key, { source }]) => source === "company" && now.fields[key]?.source === "contact");
}
