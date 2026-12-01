/** True on the change from hidden to shown: the window loads its questions again then, because they may have been answered while it was minimised. */
export function askScoreReloadOnReveal(wasHidden: boolean, hidden: boolean): boolean {
  return wasHidden && !hidden;
}
