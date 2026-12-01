/**
 * Whether the Ask Score button, window and Ctrl J exist for this person. Where Score is connected, everyone has them. Where it is not,
 * only a person who can connect it (mcp update) does: for them the button says "not connected" and leads to Setup; for anyone else
 * there is nothing to do, so there is no button and Ctrl J does nothing.
 */
export function askScoreAvailable(connected: boolean, canConnect: boolean): boolean {
  return connected || canConnect;
}
