"use client";

import { useRef, type ReactNode } from "react";

// The "More" menu of the task drawer (mockup): one primary action stays visible and the rest sit in here. A native
// details element; it closes itself when a button or link inside is used (except data-keep-open ones), or on Escape.
export function TaskMoreMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details
      className="more-menu"
      ref={ref}
      onKeyDown={(event) => {
        // Escape closes the open menu first; the drawer stays until the next Escape.
        if (event.key === "Escape" && ref.current?.open) {
          // React listens on the document, as the drawer does, so a plain stopPropagation would not keep the drawer open.
          event.nativeEvent.stopImmediatePropagation();
          ref.current.removeAttribute("open");
          ref.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary className="btn">More</summary>
      <div
        className="pop stack"
        onClick={(event) => {
          const target = event.target as HTMLElement;
          // The Mark failed opener and its form are marked data-keep-open, so the menu stays while the form is filled in and any
          // error from the server shows inside it.
          const keep = target.closest("[data-keep-open]");
          if (keep && event.currentTarget.contains(keep)) return;
          if (target.closest("button, a")) ref.current?.removeAttribute("open");
        }}
      >
        {children}
      </div>
    </details>
  );
}
