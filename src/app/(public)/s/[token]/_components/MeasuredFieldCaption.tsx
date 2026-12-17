"use client";

import { useRef, type ComponentProps } from "react";
import { FieldCaption } from "./FieldCaption";
import { useShownSize } from "./use-shown-size";

// The field guide, measured once it is drawn so that it is placed by the room it really takes: with "Change" or a problem
// line it is wider and taller than it usually is.
export function MeasuredFieldCaption(props: Omit<ComponentProps<typeof FieldCaption>, "own" | "spanRef">) {
  const ref = useRef<HTMLSpanElement>(null);
  const own = useShownSize(ref);
  return <FieldCaption {...props} own={own} spanRef={ref} />;
}
