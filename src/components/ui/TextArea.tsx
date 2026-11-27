"use client";

import { useCallback, useLayoutEffect, useRef, type ComponentProps } from "react";
import { cx } from "./cx";
import { autosizeTextArea } from "./autosize-textarea";

export type TextAreaProps = ComponentProps<"textarea">;

// Grows with its text so the page scrolls, not the box. Browsers with field-sizing do it in CSS (controls.css);
// the rest get the same from autosizeTextArea, run on typing, on a changed value and when the width changes.
export function TextArea({ className, ref, onInput, ...rest }: TextAreaProps) {
  const local = useRef<HTMLTextAreaElement | null>(null);
  const setRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      local.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  useLayoutEffect(() => {
    const node = local.current;
    if (!node) return;
    autosizeTextArea(node);
    if (typeof ResizeObserver === "undefined") return;
    let width = node.clientWidth;
    const observer = new ResizeObserver(() => {
      if (node.clientWidth === width) return;
      width = node.clientWidth;
      autosizeTextArea(node);
    });
    observer.observe(node);
    return () => observer.disconnect();
  });
  return (
    <textarea
      ref={setRef}
      className={cx("input", className)}
      onInput={(event) => {
        autosizeTextArea(event.currentTarget);
        onInput?.(event);
      }}
      {...rest}
    />
  );
}
