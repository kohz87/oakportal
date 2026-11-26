// Identity admin — raw client sanctioned by CONTRACTS §2 (pending)
// True when a change takes away the last counted Admin. countedAdmins includes the person being changed.
export function leavesNoAdmin(input: { countedBefore: boolean; countedAfter: boolean; countedAdmins: number }): boolean {
  return input.countedBefore && !input.countedAfter && input.countedAdmins <= 1;
}
