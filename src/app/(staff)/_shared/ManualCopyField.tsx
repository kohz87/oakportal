"use client";

import { useEffect, useRef } from "react";

// Shown when copying failed: the text sits in a read-only box, already selected, so Ctrl C finishes the job.
export function ManualCopyField({ text, label }: { text: string; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, [text]);
  return <input ref={ref} className="input" readOnly aria-label={label} value={text} onFocus={(e) => e.currentTarget.select()} />;
}
