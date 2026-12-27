import { joinNames } from "@/lib/labels/join-names";
import { countDeadRefs } from "./count-dead-refs";
import { findBlanks } from "./find-blanks";
import { listGaps } from "./list-gaps";
import type { LiveDocument } from "./live-document";
import { doubledPeopleNeeds } from "./people/doubled-people-needs";
import { emptyPeopleLists } from "./people/empty-people-lists";
import { unreachedPeople } from "./people/unreached-people";
import { noResolutionNeed } from "./sections/no-resolution-need";
import { wordlessResolutions } from "./wordless-resolutions";

// What is still open in a document. blanks: places without a value. deadRefs: references to a section that prints nothing. needs: the rest in words, which somebody can mean so: a list with nobody in it, one person twice in a list, a resolution
// that says nothing, a heading for resolutions with none under it, a gap where a question stood that is not asked any more. stops: what nobody can mean so and no answer fills in, in words: a missing section, a scope of work that did not print, old dates nobody has seen put right. Only the server can tell
// (what-stops-finalising.ts). toCheck: what is worth a look and keeps nothing from going, in words; a document with any is complete, but not "nothing missing".
export type OpenPoints = { blanks: number; deadRefs: number; needs: string[]; stops?: string[]; toCheck?: string[] };

// The one answer to "is this document complete?": the page, Finalise, an envelope, an automation's run and Score's tool all ask here (on the server through open-points-of.ts). told: what is named already.
export function openPoints(live: LiveDocument, told: readonly string[] = []): OpenPoints {
  const unsaid = (name: string) => !told.some((line) => line.includes(name));
  const headless = noResolutionNeed(live);
  const unreached = [...new Set(unreachedPeople(live).map(({ name }) => name))];
  return {
    blanks: findBlanks(live).length,
    deadRefs: countDeadRefs(live),
    needs: [
      ...emptyPeopleLists(live.state).filter((label) => unsaid("under " + label + " ")).map((label) => "Nobody is listed under " + label + "."),
      ...doubledPeopleNeeds(live.state),
      ...wordlessResolutions(live).filter((name) => unsaid("“" + name + "”")).map((name) => "Resolution “" + name + "” has no wording."),
      ...(headless ? [headless] : []),
      ...listGaps(live).map((gap) => "Write in the text what belongs where it says “" + gap + "”."),
    ],
    ...(unreached.length > 0 ? { toCheck: [joinNames(unreached) + (unreached.length === 1 ? " has" : " have") + " no email or phone number. The letter can go without."] } : {}),
  };
}
