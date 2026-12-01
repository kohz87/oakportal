/** Whether the Ask Score window exists (mounted: its typed question and conversation are kept) and whether it is showing (open). */
export interface AskScoreWindowState {
  mounted: boolean;
  open: boolean;
}

export type AskScoreWindowAction =
  | { type: "open" }
  | { type: "toggle" }
  /** Dash, Escape, Ctrl J or the shade: hide it but keep what was typed. */
  | { type: "minimise" }
  /** The cross: throw the window away, with what was typed. */
  | { type: "close" }
  /** The page changed; covers is whether the window sits on top of the page (see askScoreCoversPage). */
  | { type: "navigate"; covers: boolean };

export const ASK_SCORE_WINDOW_START: AskScoreWindowState = { mounted: false, open: false };

/** The window's state machine. The window is drawn while it is open or mounted, so its first opening has no empty frame. */
export function askScoreWindowReducer(state: AskScoreWindowState, action: AskScoreWindowAction): AskScoreWindowState {
  switch (action.type) {
    case "open":
      return { mounted: true, open: true };
    case "toggle":
      return state.open ? { ...state, open: false } : { mounted: true, open: true };
    case "minimise":
      return state.open ? { ...state, open: false } : state;
    case "close":
      return ASK_SCORE_WINDOW_START;
    case "navigate":
      return action.covers && state.open ? { ...state, open: false } : state;
  }
}
