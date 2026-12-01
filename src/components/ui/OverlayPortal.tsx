"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Draws dialogs and panels directly under the page body, so no table cell, sticky bar or card around the opener can trap them under
// a later row or the top bar. On the server, and while the page first hydrates, the content is drawn in place; it moves under the
// body right after. Events still bubble to the opener's parents (React portals), and a form must keep its own buttons inside the dialog.
export function OverlayPortal({ children }: { children: ReactNode }) {
  const underBody = useSyncExternalStore(() => () => {}, () => true, () => false);
  return underBody ? createPortal(children, document.body) : children;
}
