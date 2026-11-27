export interface HomeSubtitleInput {
  needFix: number;
  startHere: boolean;
  weekCount: number;
  /** A firm with no clients yet: the first-steps card is shown. */
  firstSteps?: boolean;
}

// The line under the greeting.
export function homeSubtitle(input: HomeSubtitleInput): string {
  if (input.firstSteps) return "Welcome. Set up your firm, then add your first company.";
  const top = input.startHere ? "Start with the one at the top." : "";
  if (input.needFix > 0) {
    return input.needFix + (input.needFix === 1 ? " thing needs" : " things need") + " a fix. " + top;
  }
  if (input.startHere) return top;
  if (input.weekCount > 0) {
    return input.weekCount + (input.weekCount === 1 ? " thing is" : " things are") + " due this week.";
  }
  return "Nothing is waiting on you right now.";
}
