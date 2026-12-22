import { joinNames } from "@/lib/labels/join-names";

// Who left the company since a letter was made and was taken out of it, who joined and is not in it, and who joined and was put in.
export type MovedPeople = { left: string[]; joined: string[]; added: string[] };

// Says so in plain words: "ZZ Tan is no longer listed for this company, so they were taken out of this letter, and ZZ Ong is now listed but is
// not in it." Empty when nobody came or went.
export function movedPeopleText({ left, joined, added }: MovedPeople): string {
  const [gone, fresh, put] = [left, joined, added].map((names) => [...new Set(names)]) as [string[], string[], string[]];
  const are = (names: readonly string[]) => joinNames(names) + (names.length === 1 ? " is" : " are");
  const wentOut = gone.length > 0 ? are(gone) + " no longer listed for this company, so they were taken out of this letter" : "";
  const missing = fresh.length === 0 ? "" : are(fresh) + (gone.length > 0 ? " now listed but not in it" : " now listed for this company but not in this letter");
  const cameIn = put.length > 0 ? joinNames(put) + (put.length === 1 ? " was" : " were") + " added to this letter." : "";
  return [[wentOut, missing].filter(Boolean).join(", and "), cameIn].filter(Boolean).map((one) => one.replace(/\.?$/, ".")).join(" ");
}
