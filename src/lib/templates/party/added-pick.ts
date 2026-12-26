import { ADDED_PICK } from "./added-pick-mark";

// The pick of somebody a list does not offer by itself: a person of the company with another post, or anybody in the contacts, put in by hand for one document.
// An ordinary pick stays strict, so whoever loses the post a list is for is told and never prints unseen.
export function addedPick(key: string): string {
  return key.startsWith(ADDED_PICK) ? key : ADDED_PICK + key;
}
