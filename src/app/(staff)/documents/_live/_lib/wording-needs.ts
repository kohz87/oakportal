import type { LiveDocument } from "@/lib/live-doc/live-document";
import { emptyPeopleLists } from "@/lib/live-doc/people/empty-people-lists";
import { wordlessResolutions } from "@/lib/live-doc/wordless-resolutions";

// What a document still needs beside its blanks, as its text tells: somebody for a list of people that has nobody, and the resolutions that lost their words. told: what is named already.
export function wordingNeeds(live: LiveDocument, told: readonly string[] = []): string[] {
  const unsaid = (name: string) => !told.some((line) => line.includes(name));
  return [
    ...emptyPeopleLists(live.state).filter((label) => unsaid("under " + label + " ")).map((label) => "Nobody is listed under " + label + "."),
    ...wordlessResolutions(live).filter((name) => unsaid("“" + name + "”")).map((name) => "Resolution “" + name + "” has no wording."),
  ];
}
