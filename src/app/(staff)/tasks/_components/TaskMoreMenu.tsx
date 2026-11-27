"use client";

import { useRef, type ReactNode } from "react";

// The "More" menu of the task drawer (mockup): one primary action stays visible and the rest sit in here. A native
// details element; it closes itself when a button or link inside is used.
export function TaskMoreMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details className="more-menu" ref={ref}>
      <summary className="btn">More</summary>
      <div
        className="pop stack"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button, a")) ref.current?.removeAttribute("open");
        }}
      >
        {children}
      </div>
    </details>
  );
}
