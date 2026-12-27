// The id of the part that a section gets when it is parted in its heading and what prints for each person. It is worked out from the section's own id, so it is the same each time, and it says that the
// two were always one section: a switch from before the part was there is meant for both (keep-old-switches.ts).
export function partIdOf(headId: string): string {
  return headId.slice(0, 59) + "-each";
}
