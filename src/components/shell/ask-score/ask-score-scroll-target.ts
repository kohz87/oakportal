/** The scrollTop that brings a question to the top of the message area (a little margin above it), never negative. All tops are viewport positions. */
export function askScoreScrollTarget(areaTop: number, turnTop: number, scrollTop: number): number {
  return Math.max(0, Math.round(turnTop - areaTop + scrollTop - 8));
}
