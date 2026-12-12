export interface LayerState {
  pinned: boolean;
  hover: boolean;
  focus: boolean;
  dismissed: boolean;
}

export type LayerEvent =
  "click" | "enter" | "leave" | "focus" | "blur" | "dismiss";

// The state of a layer that opens from a button: by a click (pinned), by hover, or by keyboard focus. Escape and an outside click
// dismiss it; it stays dismissed until the pointer or the focus moves again, so focus returned after Escape does not reopen it.
export function layerState(state: LayerState, event: LayerEvent): LayerState {
  switch (event) {
    case "click":
      return state.pinned
        ? { pinned: false, hover: false, focus: false, dismissed: true }
        : { ...state, pinned: true, dismissed: false };
    case "enter":
      return { ...state, hover: true, dismissed: false };
    case "leave":
      return { ...state, hover: false, dismissed: false };
    case "focus":
      return { ...state, focus: true };
    case "blur":
      return { ...state, focus: false, pinned: false, dismissed: false };
    case "dismiss":
      return { pinned: false, hover: false, focus: false, dismissed: true };
  }
}
